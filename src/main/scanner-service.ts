import { promises as fs } from 'fs';
import { join, parse } from 'path';
import os from 'os';
import { Worker } from 'worker_threads';
import { AppSettings } from '../shared/types';

export interface FolderData {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  folderCount: number;
  children: FolderData[];
  lastModified: Date;
  createdAt: Date;
  fileTypes: Record<string, number>;
  extensions: Record<string, number>;
}

export interface ScanProgress {
  isScanning: boolean;
  progress: number;
  foldersFound: number;
  currentPath: string;
  elapsedTime: number;
}

export interface DriveInfo {
  device: string;
  mountpoint: string;
  size: number;
  available: number;
  used: number;
}

export class ScannerService {
  private folderData: Map<string, FolderData> = new Map();
  private scanProgress: ScanProgress = {
    isScanning: false,
    progress: 0,
    foldersFound: 0,
    currentPath: '',
    elapsedTime: 0,
  };
  private scanStartTime: number = 0;
  private isCancelled: boolean = false;
  private abortController: AbortController | null = null;
  private excludeDirectories: string[] = [];
  private workers: Worker[] = [];
  private activeTasks: Map<number, string> = new Map();
  private pendingTasks: string[] = [];

  async getDrives(): Promise<DriveInfo[]> {
    try {
      const { execSync } = require('child_process');
      let drives: DriveInfo[] = [];

      try {
        const json = execSync(
          'powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,Size,FreeSpace | ConvertTo-Json"',
          { encoding: 'utf-8' }
        );

        const parsed = JSON.parse(json);
        const rows = Array.isArray(parsed) ? parsed : [parsed];
        drives = rows
          .filter((row: any) => row?.DeviceID && row?.Size)
          .map((row: any) => {
            const size = Number(row.Size) || 0;
            const freeSpace = Number(row.FreeSpace) || 0;
            return {
              device: row.DeviceID,
              mountpoint: `${row.DeviceID}\\`,
              size,
              available: freeSpace,
              used: Math.max(0, size - freeSpace),
            };
          });
      } catch (error) {
        console.warn('PowerShell drive query failed, falling back to WMIC.', error);
        const output = execSync('wmic logicaldisk get DeviceID,FreeSpace,Size', { encoding: 'utf-8' });
        const lines = output.trim().split('\n').slice(1);
        for (const line of lines) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 3) {
            const device = parts[0];
            const freeSpace = parseInt(parts[1], 10);
            const size = parseInt(parts[2], 10);
            if (device && size > 0) {
              drives.push({
                device,
                mountpoint: `${device}\\`,
                size,
                available: freeSpace,
                used: Math.max(0, size - freeSpace),
              });
            }
          }
        }
      }

      if (drives.length === 0) {
        return [{
          device: 'C:',
          mountpoint: 'C:\\',
          size: 0,
          available: 0,
          used: 0,
        }];
      }

      return drives;
    } catch (error) {
      console.error('Error getting drives:', error);
      // Return default drive
      return [{
        device: 'C:',
        mountpoint: 'C:\\',
        size: 0,
        available: 0,
        used: 0,
      }];
    }
  }

  async startScan(
    drivePath: string,
    onProgress?: (progress: number, foldersFound: number, currentPath: string) => void,
    settings?: Pick<AppSettings, 'excludeDirectories'>
  ): Promise<void> {
    if (this.scanProgress.isScanning) {
      this.cancelScan();
    }

    this.isCancelled = false;
    this.abortController = new AbortController();
    this.scanStartTime = Date.now();
    this.folderData.clear();
    this.excludeDirectories = settings?.excludeDirectories ? [...settings.excludeDirectories] : [];
    
    this.scanProgress = {
      isScanning: true,
      progress: 0,
      foldersFound: 0,
      currentPath: drivePath,
      elapsedTime: 0,
    };

    try {
      if (this.isExcludedPath(drivePath)) {
        this.scanProgress.isScanning = false;
        this.scanProgress.progress = 100;
        return;
      }

      const rootAccumulator: FolderData = {
        path: drivePath,
        name: parse(drivePath).base || drivePath,
        size: 0,
        fileCount: 0,
        folderCount: 0,
        children: [],
        lastModified: new Date(),
        createdAt: new Date(),
        fileTypes: {},
        extensions: {},
      };
      this.folderData.set(drivePath, rootAccumulator);

      const rootTotals = {
        size: 0,
        fileCount: 0,
        folderCount: 0,
        fileTypes: {} as Record<string, number>,
        extensions: {} as Record<string, number>,
        lastModified: undefined as Date | undefined,
      };
      const childIndexMap = new Map<string, number>();
      const tasks: string[] = [];

      let rootCreatedAt = new Date();
      let rootLastModified = new Date();
      try {
        const stats = await fs.stat(drivePath);
        rootCreatedAt = stats.birthtime;
        rootLastModified = stats.mtime;
      } catch {
        // Ignore stat failures on drive root
      }

      const dirents = await fs.readdir(drivePath, { withFileTypes: true });
      for (const dirent of dirents) {
        const fullPath = join(drivePath, dirent.name);

        if (dirent.isDirectory()) {
          if (this.isExcludedPath(fullPath)) {
            continue;
          }

          childIndexMap.set(fullPath, rootAccumulator.children.length);
          rootAccumulator.children.push({
            path: fullPath,
            name: dirent.name,
            size: 0,
            fileCount: 0,
            folderCount: 0,
            children: [],
            lastModified: new Date(),
            createdAt: new Date(),
            fileTypes: {},
            extensions: {},
          });
          tasks.push(fullPath);
        } else if (dirent.isFile()) {
          try {
            const stats = await fs.stat(fullPath);
            rootTotals.size += stats.size;
            rootTotals.fileCount += 1;
            const ext = this.getFileType(fullPath);
            rootTotals.fileTypes[ext] = (rootTotals.fileTypes[ext] || 0) + 1;
            const extension = this.getExtension(fullPath);
            rootTotals.extensions[extension] = (rootTotals.extensions[extension] || 0) + 1;
            if (stats.mtime > rootLastModified) {
              rootLastModified = stats.mtime;
            }
          } catch {
            // Skip files we can't access
          }
        }
      }

      rootAccumulator.size = rootTotals.size;
      rootAccumulator.fileCount = rootTotals.fileCount;
      rootAccumulator.folderCount = rootTotals.folderCount;
      rootAccumulator.fileTypes = rootTotals.fileTypes;
      rootAccumulator.extensions = rootTotals.extensions;
      rootAccumulator.createdAt = rootCreatedAt;
      rootAccumulator.lastModified = rootLastModified;
      rootTotals.lastModified = rootLastModified;

      await this.runWorkerPool(tasks, rootAccumulator, childIndexMap, rootTotals, onProgress);
      
      this.scanProgress.isScanning = false;
      this.scanProgress.progress = 100;
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Scan error:', error);
        this.scanProgress.isScanning = false;
        throw error;
      }
    }
  }

  cancelScan(): void {
    this.isCancelled = true;
    this.abortController?.abort();
    this.shutdownWorkers();
    this.scanProgress.isScanning = false;
  }

  getProgress(): ScanProgress {
    this.scanProgress.elapsedTime = Date.now() - this.scanStartTime;
    return { ...this.scanProgress };
  }

  getFolderData(): FolderData[] {
    // Return top-level folders sorted by size
    const rootData = this.folderData.values().next().value;
    if (!rootData) return [];
    
    return [...rootData.children]
      .sort((a, b) => b.size - a.size)
      .slice(0, 100); // Return top 100 folders
  }

  getRootData(): FolderData | null {
    return this.folderData.values().next().value || null;
  }

  async deleteFolder(path: string, useRecycleBin: boolean): Promise<void> {
    if (useRecycleBin) {
      // Move to recycle bin using PowerShell
      const { execSync } = require('child_process');
      execSync(`PowerShell -Command "Add-Type -AssemblyName Microsoft.VisualBasic; [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('${path}', 'OnlyErrorDialogs', 'SendToRecycleBin')"`);
    } else {
      // Permanent delete
      await fs.rm(path, { recursive: true, force: true });
    }
  }

  private async runWorkerPool(
    tasks: string[],
    rootAccumulator: FolderData,
    childIndexMap: Map<string, number>,
    rootTotals: { size: number; fileCount: number; folderCount: number; fileTypes: Record<string, number>; extensions: Record<string, number>; lastModified?: Date },
    onProgress?: (progress: number, foldersFound: number, currentPath: string) => void
  ): Promise<void> {
    if (tasks.length === 0) {
      return;
    }

    this.shutdownWorkers();
    this.pendingTasks = [...tasks];

    const maxWorkers = Math.min(Math.max(os.cpus().length || 4, 2), 6);
    const workerCount = Math.min(maxWorkers, this.pendingTasks.length);
    if (workerCount === 0) {
      return;
    }

    const completedChildren = new Set<string>();
    const workerPath = join(__dirname, 'workers', 'scanner-worker.js');

    await new Promise<void>((resolve, reject) => {
      let activeWorkers = 0;
      let settled = false;
      const retiringWorkers = new Set<number>();

      const finalize = (result?: { error?: Error }) => {
        if (settled) return;
        settled = true;
        this.abortController?.signal.removeEventListener('abort', abortHandler);
        this.shutdownWorkers();
        if (result?.error) {
          reject(result.error);
        } else {
          resolve();
        }
      };

      const abortHandler = () => {
        finalize({ error: this.createAbortError() });
      };

      this.abortController?.signal.addEventListener('abort', abortHandler);

      const finalizeWorker = async (worker: Worker) => {
        retiringWorkers.add(worker.threadId);
        try {
          await worker.terminate();
        } catch {
          // Ignore termination errors
        }
        this.workers = this.workers.filter((item) => item !== worker);
        activeWorkers -= 1;
        if (activeWorkers <= 0 && !settled) {
          finalize();
        }
      };

      const assignNextTask = (worker: Worker) => {
        if (this.abortController?.signal.aborted || this.isCancelled) {
          finalize({ error: this.createAbortError() });
          return;
        }

        const nextTask = this.pendingTasks.shift();
        if (!nextTask) {
          this.activeTasks.delete(worker.threadId);
          finalizeWorker(worker);
          return;
        }

        this.activeTasks.set(worker.threadId, nextTask);
        this.scanProgress.currentPath = nextTask;
        onProgress?.(this.scanProgress.progress, this.scanProgress.foldersFound, nextTask);

        worker.postMessage({
          type: 'scan',
          path: nextTask,
          excludeDirectories: this.excludeDirectories,
        });
      };

      const handleWorkerMessage = (worker: Worker, message: any) => {
        if (this.abortController?.signal.aborted || this.isCancelled) {
          finalize({ error: this.createAbortError() });
          return;
        }

        if (message?.type === 'progress') {
          const delta = Number(message.foldersFoundDelta) || 0;
          if (delta > 0) {
            this.scanProgress.foldersFound += delta;
            this.scanProgress.progress = Math.min(99, (this.scanProgress.foldersFound / 1000) * 100);
          }
          if (message.currentPath) {
            this.scanProgress.currentPath = message.currentPath;
          }
          onProgress?.(this.scanProgress.progress, this.scanProgress.foldersFound, this.scanProgress.currentPath);
          return;
        }

        if (message?.type === 'result') {
          const result = message.data as FolderData | null;
          if (result && !completedChildren.has(result.path)) {
            completedChildren.add(result.path);

            const index = childIndexMap.get(result.path);
            if (index !== undefined) {
              rootAccumulator.children[index] = result;
            }

            rootTotals.size += result.size;
            rootTotals.fileCount += result.fileCount;
            rootTotals.folderCount += result.folderCount + 1;
            for (const [type, count] of Object.entries(result.fileTypes)) {
              rootTotals.fileTypes[type] = (rootTotals.fileTypes[type] || 0) + count;
            }
            for (const [ext, count] of Object.entries(result.extensions || {})) {
              rootTotals.extensions[ext] = (rootTotals.extensions[ext] || 0) + count;
            }
            if (!rootTotals.lastModified || new Date(result.lastModified) > rootTotals.lastModified) {
              rootTotals.lastModified = new Date(result.lastModified);
            }

            rootAccumulator.size = rootTotals.size;
            rootAccumulator.fileCount = rootTotals.fileCount;
            rootAccumulator.folderCount = rootTotals.folderCount;
            rootAccumulator.fileTypes = rootTotals.fileTypes;
            rootAccumulator.extensions = rootTotals.extensions;
            if (rootTotals.lastModified) {
              rootAccumulator.lastModified = rootTotals.lastModified;
            }
            if (!rootAccumulator.createdAt) {
              rootAccumulator.createdAt = new Date();
            }
          }

          this.activeTasks.delete(worker.threadId);
          assignNextTask(worker);
          return;
        }

        if (message?.type === 'error') {
          console.warn('Worker scan error:', message.error);
          this.activeTasks.delete(worker.threadId);
          assignNextTask(worker);
        }
      };

      const spawnWorker = () => {
        try {
          const worker = new Worker(workerPath);
          this.workers.push(worker);
          activeWorkers += 1;

          worker.on('message', (message) => handleWorkerMessage(worker, message));
          worker.on('error', (error) => {
            console.error('Worker thread error:', error);
            this.activeTasks.delete(worker.threadId);
            assignNextTask(worker);
          });
          worker.on('exit', () => {
            if (retiringWorkers.has(worker.threadId)) {
              retiringWorkers.delete(worker.threadId);
              return;
            }

            const activeTask = this.activeTasks.get(worker.threadId);
            if (activeTask) {
              this.activeTasks.delete(worker.threadId);
              this.pendingTasks.unshift(activeTask);
            }

            this.workers = this.workers.filter((item) => item !== worker);
            activeWorkers -= 1;

            if (!settled && this.pendingTasks.length > 0) {
              spawnWorker();
              return;
            }

            if (!settled && activeWorkers <= 0) {
              finalize();
            }
          });

          assignNextTask(worker);
        } catch (error) {
          console.error('Failed to start worker thread:', error);
          finalize({ error: error as Error });
        }
      };

      for (let i = 0; i < workerCount; i += 1) {
        spawnWorker();
      }

      if (workerCount === 0) {
        finalize();
      }
    });
  }

  private async scanDirectory(
    dirPath: string,
    signal: AbortSignal,
    onProgress?: (progress: number, foldersFound: number, currentPath: string) => void,
    isRoot: boolean = false,
    rootAccumulator?: FolderData
  ): Promise<FolderData | null> {
    if (signal.aborted) {
      throw this.createAbortError();
    }

    if (!isRoot && this.isExcludedPath(dirPath)) {
      return null;
    }

    const entries: FolderData[] = isRoot && rootAccumulator ? rootAccumulator.children : [];
    let totalSize = 0;
    let totalFileCount = 0;
    let totalFolderCount = 0;
    const fileTypes: Record<string, number> = {};
    const extensions: Record<string, number> = {};
    let createdAt = new Date();
    let lastModified = new Date();

    try {
      try {
        const stats = await fs.stat(dirPath);
        createdAt = stats.birthtime;
        lastModified = stats.mtime;
      } catch {
        // Ignore stat failures for directories
      }

      const dirents = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const dirent of dirents) {
        if (signal.aborted) {
          throw this.createAbortError();
        }

        const fullPath = join(dirPath, dirent.name);
        
        try {
          if (dirent.isDirectory()) {
            if (this.isExcludedPath(fullPath)) {
              continue;
            }

            let placeholderIndex = -1;
            if (isRoot && rootAccumulator) {
              placeholderIndex = entries.length;
              entries.push({
                path: fullPath,
                name: dirent.name,
                size: 0,
                fileCount: 0,
                folderCount: 0,
                children: [],
                lastModified: new Date(),
                createdAt: new Date(),
                fileTypes: {},
                extensions: {},
              });
            }

            const childData = await this.scanDirectory(fullPath, signal, onProgress);
            if (childData) {
              if (placeholderIndex >= 0) {
                entries[placeholderIndex] = childData;
              } else {
                entries.push(childData);
              }
              totalSize += childData.size;
              totalFolderCount += childData.folderCount + 1;
              totalFileCount += childData.fileCount;
              
              // Merge file types
              for (const [type, count] of Object.entries(childData.fileTypes)) {
                fileTypes[type] = (fileTypes[type] || 0) + count;
              }
              for (const [ext, count] of Object.entries(childData.extensions || {})) {
                extensions[ext] = (extensions[ext] || 0) + count;
              }
              const childModified = new Date(childData.lastModified);
              if (childModified > lastModified) {
                lastModified = childModified;
              }
            }
          } else if (dirent.isFile()) {
            const stats = await fs.stat(fullPath);
            const size = stats.size;
            totalSize += size;
            totalFileCount++;
            
            // Track file type
            const ext = this.getFileType(fullPath);
            fileTypes[ext] = (fileTypes[ext] || 0) + 1;
            const extension = this.getExtension(fullPath);
            extensions[extension] = (extensions[extension] || 0) + 1;
            if (stats.mtime > lastModified) {
              lastModified = stats.mtime;
            }
          }
        } catch (error) {
          // Skip files/folders we can't access
          console.warn(`Skipping ${fullPath}:`, error);
        }
      }

      // Update progress
      this.scanProgress.foldersFound++;
      this.scanProgress.currentPath = dirPath;
      
      // Calculate progress (this is an approximation)
      this.scanProgress.progress = Math.min(99, this.scanProgress.foldersFound / 1000 * 100);
      
      if (onProgress) {
        onProgress(this.scanProgress.progress, this.scanProgress.foldersFound, dirPath);
      }

      const result: FolderData = {
        path: dirPath,
        name: parse(dirPath).base || dirPath,
        size: totalSize,
        fileCount: totalFileCount,
        folderCount: totalFolderCount,
        children: entries,
        lastModified,
        createdAt,
        fileTypes,
        extensions,
      };

      if (isRoot && rootAccumulator) {
        rootAccumulator.size = result.size;
        rootAccumulator.fileCount = result.fileCount;
        rootAccumulator.folderCount = result.folderCount;
        rootAccumulator.fileTypes = result.fileTypes;
        rootAccumulator.extensions = result.extensions;
        rootAccumulator.lastModified = result.lastModified;
        rootAccumulator.createdAt = result.createdAt;
        return rootAccumulator;
      }

      return result;
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        throw error;
      }
      console.error(`Error scanning ${dirPath}:`, error);
      throw error;
    }
  }

  private getFileType(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase() || 'unknown';
    
    const typeGroups: Record<string, string[]> = {
      'Images': ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico', 'tif', 'tiff'],
      'Videos': ['mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpeg', 'mpg'],
      'Audio': ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a', 'opus'],
      'Documents': ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'odt', 'ods'],
      'Archives': ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'z', 'tgz', 'tbz2'],
      'Code': ['js', 'ts', 'py', 'java', 'c', 'cpp', 'cs', 'go', 'rb', 'php', 'html', 'css', 'scss', 'json', 'xml', 'md', 'yaml', 'yml'],
      'Executables': ['exe', 'msi', 'bat', 'cmd', 'sh', 'ps1', 'dll', 'sys'],
    };

    for (const [type, extensions] of Object.entries(typeGroups)) {
      if (extensions.includes(ext)) {
        return type;
      }
    }
    
    return 'Other';
  }

  private getExtension(filePath: string): string {
    const ext = filePath.split('.').pop()?.toLowerCase();
    if (!ext || ext === filePath.toLowerCase()) {
      return 'unknown';
    }
    return ext;
  }

  private isExcludedPath(path: string): boolean {
    if (!this.excludeDirectories.length) return false;
    const normalizedPath = this.normalizePath(path);

    return this.excludeDirectories.some((exclude) => {
      const normalizedExclude = this.normalizePath(exclude);
      if (!normalizedExclude) return false;
      return normalizedPath === normalizedExclude || normalizedPath.startsWith(`${normalizedExclude}\\`);
    });
  }

  private normalizePath(path: string): string {
    const normalized = path.replace(/\//g, '\\').replace(/\\\\+/g, '\\');
    if (normalized.length > 3 && normalized.endsWith('\\')) {
      return normalized.slice(0, -1).toLowerCase();
    }
    return normalized.toLowerCase();
  }

  private createAbortError(): Error {
    const error = new Error('Scan cancelled');
    error.name = 'AbortError';
    return error;
  }

  private shutdownWorkers(): void {
    for (const worker of this.workers) {
      try {
        worker.postMessage({ type: 'cancel' });
      } catch {
        // Ignore worker message errors
      }
      worker.terminate().catch(() => undefined);
    }
    this.workers = [];
    this.activeTasks.clear();
    this.pendingTasks = [];
  }
}
