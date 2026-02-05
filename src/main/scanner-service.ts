import { promises as fs } from 'fs';
import { join, parse } from 'path';

export interface FolderData {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  folderCount: number;
  children: FolderData[];
  lastModified: Date;
  fileTypes: Record<string, number>;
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

  async getDrives(): Promise<DriveInfo[]> {
    try {
      const drives: DriveInfo[] = [];
      
      // Try to get drive information using child_process
      const { execSync } = require('child_process');
      const output = execSync('wmic logicaldisk get DeviceID,Size,FreeSpace', { encoding: 'utf-8' });
      
      const lines = output.trim().split('\n').slice(1); // Skip header
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 3) {
          const device = parts[0];
          const size = parseInt(parts[1], 10);
          const freeSpace = parseInt(parts[2], 10);
          
          if (device && size > 0) {
            drives.push({
              device,
              mountpoint: device + '\\',
              size,
              available: freeSpace,
              used: size - freeSpace,
            });
          }
        }
      }
      
      // If no drives found, add a default option
      if (drives.length === 0) {
        drives.push({
          device: 'C:',
          mountpoint: 'C:\\',
          size: 0,
          available: 0,
          used: 0,
        });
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

  async startScan(drivePath: string, onProgress?: (progress: number, foldersFound: number, currentPath: string) => void): Promise<void> {
    this.isCancelled = false;
    this.abortController = new AbortController();
    this.scanStartTime = Date.now();
    this.folderData.clear();
    
    this.scanProgress = {
      isScanning: true,
      progress: 0,
      foldersFound: 0,
      currentPath: drivePath,
      elapsedTime: 0,
    };

    try {
      const rootData = await this.scanDirectory(drivePath, this.abortController.signal, onProgress);
      
      if (rootData) {
        this.folderData.set(drivePath, rootData);
      }
      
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
    
    return rootData.children
      .sort((a, b) => b.size - a.size)
      .slice(0, 100); // Return top 100 folders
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

  private async scanDirectory(
    dirPath: string,
    signal: AbortSignal,
    onProgress?: (progress: number, foldersFound: number, currentPath: string) => void
  ): Promise<FolderData> {
    if (signal.aborted) {
      throw new Error('Scan cancelled');
    }

    const entries: FolderData[] = [];
    let totalSize = 0;
    let totalFileCount = 0;
    let totalFolderCount = 0;
    const fileTypes: Record<string, number> = {};

    try {
      const dirents = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const dirent of dirents) {
        if (signal.aborted) {
          throw new Error('Scan cancelled');
        }

        const fullPath = join(dirPath, dirent.name);
        
        try {
          if (dirent.isDirectory()) {
            const childData = await this.scanDirectory(fullPath, signal, onProgress);
            if (childData) {
              entries.push(childData);
              totalSize += childData.size;
              totalFolderCount += childData.folderCount + 1;
              totalFileCount += childData.fileCount;
              
              // Merge file types
              for (const [type, count] of Object.entries(childData.fileTypes)) {
                fileTypes[type] = (fileTypes[type] || 0) + count;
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

      return {
        path: dirPath,
        name: parse(dirPath).base || dirPath,
        size: totalSize,
        fileCount: totalFileCount,
        folderCount: totalFolderCount,
        children: entries,
        lastModified: new Date(),
        fileTypes,
      };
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
}