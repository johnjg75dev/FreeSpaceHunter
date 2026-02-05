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

export interface SafetyCheckResult {
  allowed: boolean;
  message: string;
  size: number;
  isSystemPath: boolean;
}

export type FileTypeFilter = 
  | 'all'
  | 'Images'
  | 'Videos'
  | 'Audio'
  | 'Documents'
  | 'Archives'
  | 'Code'
  | 'Executables'
  | 'Other';

export type SortBy = 'size' | 'name' | 'date';
export type SortOrder = 'asc' | 'desc';