// Type declarations for Electron API exposed via contextBridge

interface ElectronAPI {
  // Drive operations
  getDrives: () => Promise<DriveInfo[]>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<AppSettings>;
  
  // Scan operations
  startScan: (drivePath: string) => Promise<{ success: boolean }>;
  cancelScan: () => Promise<{ success: boolean }>;
  getScanProgress: () => Promise<ScanProgress>;
  getFolderData: () => Promise<FolderData[]>;
  exportReport: () => Promise<{ success?: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  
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
  createdAt: Date;
  fileTypes: Record<string, number>;
  extensions: Record<string, number>;
}

interface SafetyCheckResult {
  allowed: boolean;
  message: string;
  size: number;
  isSystemPath: boolean;
}

interface AppSettings {
  excludeDirectories: string[];
  confirmDelete: boolean;
  showNotifications: boolean;
  theme: 'light' | 'dark';
  language: string;
  childDisplayLimit: number;
  exportMaxDepth: number;
  exportMaxChildrenPerLevel: number;
  searchPresets: SearchPreset[];
}

interface SearchPreset {
  id: string;
  name: string;
  criteria: AdvancedSearchCriteria;
}

interface AdvancedSearchCriteria {
  nameIncludes: string;
  nameExcludes: string;
  pathIncludes: string;
  pathExcludes: string;
  extensionsInclude: string;
  extensionsExclude: string;
  minSize: number | null;
  maxSize: number | null;
  modifiedAfter: string;
  modifiedBefore: string;
  createdAfter: string;
  createdBefore: string;
  includeDirectories: string;
  excludeDirectories: string;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
