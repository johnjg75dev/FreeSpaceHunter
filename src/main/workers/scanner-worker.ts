import { parentPort } from 'worker_threads';
import { promises as fs } from 'fs';
import { join, parse } from 'path';

interface FolderData {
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

interface ScanMessage {
  type: 'scan';
  path: string;
  excludeDirectories?: string[];
}

interface CancelMessage {
  type: 'cancel';
}

type WorkerMessage = ScanMessage | CancelMessage;

interface ProgressState {
  foldersFound: number;
  lastSentCount: number;
  lastSentAt: number;
}

let isCancelled = false;

const TYPE_GROUPS: Record<string, string[]> = {
  Images: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp', 'ico', 'tif', 'tiff'],
  Videos: ['mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv', 'webm', 'm4v', 'mpeg', 'mpg'],
  Audio: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a', 'opus'],
  Documents: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf', 'odt', 'ods'],
  Archives: ['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'z', 'tgz', 'tbz2'],
  Code: ['js', 'ts', 'py', 'java', 'c', 'cpp', 'cs', 'go', 'rb', 'php', 'html', 'css', 'scss', 'json', 'xml', 'md', 'yaml', 'yml'],
  Executables: ['exe', 'msi', 'bat', 'cmd', 'sh', 'ps1', 'dll', 'sys'],
};

const createAbortError = () => {
  const error = new Error('Scan cancelled');
  error.name = 'AbortError';
  return error;
};

const normalizePath = (path: string): string => {
  const normalized = path.replace(/\//g, '\\').replace(/\\\\+/g, '\\');
  if (normalized.length > 3 && normalized.endsWith('\\')) {
    return normalized.slice(0, -1).toLowerCase();
  }
  return normalized.toLowerCase();
};

const isExcludedPath = (path: string, excludeDirectories: string[]): boolean => {
  if (!excludeDirectories.length) return false;
  const normalizedPath = normalizePath(path);

  return excludeDirectories.some((exclude) => {
    const normalizedExclude = normalizePath(exclude);
    if (!normalizedExclude) return false;
    return normalizedPath === normalizedExclude || normalizedPath.startsWith(`${normalizedExclude}\\`);
  });
};

const getFileType = (filePath: string): string => {
  const ext = filePath.split('.').pop()?.toLowerCase() || 'unknown';
  for (const [type, extensions] of Object.entries(TYPE_GROUPS)) {
    if (extensions.includes(ext)) {
      return type;
    }
  }
  return 'Other';
};

const getExtension = (filePath: string): string => {
  const ext = filePath.split('.').pop()?.toLowerCase();
  if (!ext || ext === filePath.toLowerCase()) {
    return 'unknown';
  }
  return ext;
};

const maybeSendProgress = (progress: ProgressState, currentPath: string) => {
  const now = Date.now();
  if (now - progress.lastSentAt < 200) return;

  const delta = progress.foldersFound - progress.lastSentCount;
  if (delta <= 0) return;

  progress.lastSentCount = progress.foldersFound;
  progress.lastSentAt = now;
  parentPort?.postMessage({
    type: 'progress',
    foldersFoundDelta: delta,
    currentPath,
  });
};

const scanDirectory = async (
  dirPath: string,
  excludeDirectories: string[],
  progress: ProgressState
): Promise<FolderData | null> => {
  if (isCancelled) {
    throw createAbortError();
  }

  if (isExcludedPath(dirPath, excludeDirectories)) {
    return null;
  }

  const entries: FolderData[] = [];
  let totalSize = 0;
  let totalFileCount = 0;
  let totalFolderCount = 0;
  const fileTypes: Record<string, number> = {};
  const extensions: Record<string, number> = {};
  let createdAt = new Date();
  let lastModified = new Date();

  let dirents: Array<import('fs').Dirent> = [];
  try {
    try {
      const stats = await fs.stat(dirPath);
      createdAt = stats.birthtime;
      lastModified = stats.mtime;
    } catch {
      // Ignore stat failures for directories
    }

    dirents = await fs.readdir(dirPath, { withFileTypes: true });
  } catch {
    progress.foldersFound += 1;
    maybeSendProgress(progress, dirPath);
    return {
      path: dirPath,
      name: parse(dirPath).base || dirPath,
      size: 0,
      fileCount: 0,
      folderCount: 0,
      children: [],
      lastModified,
      createdAt,
      fileTypes: {},
      extensions: {},
    };
  }

  for (const dirent of dirents) {
    if (isCancelled) {
      throw createAbortError();
    }

    const fullPath = join(dirPath, dirent.name);

    try {
      if (dirent.isDirectory()) {
        const childData = await scanDirectory(fullPath, excludeDirectories, progress);
        if (childData) {
          entries.push(childData);
          totalSize += childData.size;
          totalFolderCount += childData.folderCount + 1;
          totalFileCount += childData.fileCount;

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
        totalSize += stats.size;
        totalFileCount++;
        const ext = getFileType(fullPath);
        fileTypes[ext] = (fileTypes[ext] || 0) + 1;
        const extension = getExtension(fullPath);
        extensions[extension] = (extensions[extension] || 0) + 1;
        if (stats.mtime > lastModified) {
          lastModified = stats.mtime;
        }
      }
    } catch {
      // Skip files/folders we can't access
    }
  }

  progress.foldersFound += 1;
  maybeSendProgress(progress, dirPath);

  return {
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
};

parentPort?.on('message', async (message: WorkerMessage) => {
  if (message.type === 'cancel') {
    isCancelled = true;
    return;
  }

  if (message.type !== 'scan') return;

  isCancelled = false;
  const excludeDirectories = (message.excludeDirectories || []).map((entry) => entry.trim()).filter(Boolean);

  const progress: ProgressState = {
    foldersFound: 0,
    lastSentCount: 0,
    lastSentAt: 0,
  };

  try {
    const result = await scanDirectory(message.path, excludeDirectories, progress);

    if (progress.foldersFound > progress.lastSentCount) {
      parentPort?.postMessage({
        type: 'progress',
        foldersFoundDelta: progress.foldersFound - progress.lastSentCount,
        currentPath: message.path,
      });
    }

    if (isCancelled) {
      parentPort?.postMessage({ type: 'cancelled' });
      return;
    }

    parentPort?.postMessage({ type: 'result', data: result });
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      parentPort?.postMessage({ type: 'cancelled' });
    } else {
      parentPort?.postMessage({ type: 'error', error: (error as Error).message });
    }
  }
});
