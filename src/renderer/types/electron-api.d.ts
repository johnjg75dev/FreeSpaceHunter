// Type declarations for Electron API exposed via contextBridge

interface ElectronAPI {
  // Drive operations
  getDrives: () => Promise<DriveInfo[]>;
  
  // Scan operations
  startScan: (drivePath: string) => Promise<{ success: boolean }>;
  cancelScan: () => Promise<{ success: boolean }>;
  getScanProgress: () => Promise<ScanProgress>;
  getFolderData: () => Promise<FolderData[]>;
  
  // Delete operations
  deleteFolder: (path: string, useRecycleBin: boolean) => Promise<{ success: boolean; freedSpace?: number }>;
  checkPathSafety: (path: string) => Promise<SafetyCheckResult>;
  showDeleteConfirmation: (path: string, size: number) => Promise<{ buttonIndex: number }>;
  
  // File operations
  openFolder: (path: string) => Promise<{ success: boolean }>;
  
  // Event listeners for real-time updates
  onScanProgress: (callback: (progress: number, foldersFound: number, currentPath: string) => void) => void;
  onFolderUpdate: (callback: (folders: FolderData[]) => void) => void;
  onScanCompleted: (callback: () => void) => void;
  
  // Remove event listeners
  removeAllListeners: (channel: string) => void;
}

interface DriveInfo {
  device: string;
  mountpoint: string;
  size: number;
  available: number;
  used: number;
}

interface ScanProgress {
  isScanning: boolean;
  progress: number;
  foldersFound: number;
  currentPath: string;
  elapsedTime: number;
}

interface FolderData {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  folderCount: number;
  children: FolderData[];
  lastModified: Date;
  fileTypes: Record<string, number>;
}

interface SafetyCheckResult {
  allowed: boolean;
  message: string;
  size: number;
  isSystemPath: boolean;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
