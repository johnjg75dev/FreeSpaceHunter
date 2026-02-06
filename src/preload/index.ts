import { contextBridge, ipcRenderer } from 'electron';

// Define the API that will be exposed to the renderer process
const api = {
  // Drive operations
  getDrives: () => ipcRenderer.invoke('get-drives'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),
  
  // Scan operations
  startScan: (drivePath: string) => ipcRenderer.invoke('start-scan', drivePath),
  cancelScan: () => ipcRenderer.invoke('cancel-scan'),
  getScanProgress: () => ipcRenderer.invoke('get-scan-progress'),
  getFolderData: () => ipcRenderer.invoke('get-folder-data'),
  exportReport: () => ipcRenderer.invoke('export-report'),
  
  // Delete operations
  deleteFolder: (path: string, useRecycleBin: boolean) => 
    ipcRenderer.invoke('delete-folder', path, useRecycleBin),
  checkPathSafety: (path: string) => ipcRenderer.invoke('check-path-safety', path),
  showDeleteConfirmation: (path: string, size: number) => 
    ipcRenderer.invoke('show-delete-confirmation', path, size),
  
  // File operations
  openFolder: (path: string) => ipcRenderer.invoke('open-folder', path),
  
  // Event listeners for real-time updates
  onScanProgress: (callback: (progress: number, foldersFound: number, currentPath: string) => void) => {
    ipcRenderer.on('scan-progress', (_event, progress, foldersFound, currentPath) => {
      callback(progress, foldersFound, currentPath);
    });
  },
  onFolderUpdate: (callback: (folders: any[]) => void) => {
    ipcRenderer.on('folder-update', (_event, folders) => {
      callback(folders);
    });
  },
  onScanCompleted: (callback: () => void) => {
    ipcRenderer.on('scan-completed', () => {
      callback();
    });
  },
  
  // Remove event listeners
  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  },
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', api);

// Also expose it as default for easier imports
export default api;
