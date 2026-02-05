import { dialog } from 'electron';
import { ScannerService } from './scanner-service';
import { SafetyChecks } from './utils/safety-checks';

const scannerService = new ScannerService();

export const IPC_HANDLERS = [
  {
    channel: 'get-drives',
    handler: async () => {
      try {
        return await scannerService.getDrives();
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
  },
  {
    channel: 'start-scan',
    handler: async (_event, drivePath: string) => {
      try {
        // Start scanning and send progress updates via callback
        await scannerService.startScan(drivePath, (progress, foldersFound, currentPath) => {
          // This callback will be called from the main process
        });
        return { success: true };
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
  },
  {
    channel: 'cancel-scan',
    handler: async () => {
      try {
        scannerService.cancelScan();
        return { success: true };
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
  },
  {
    channel: 'get-scan-progress',
    handler: async () => {
      return scannerService.getProgress();
    },
  },
  {
    channel: 'get-folder-data',
    handler: async () => {
      return scannerService.getFolderData();
    },
  },
  {
    channel: 'delete-folder',
    handler: async (_event, path: string, useRecycleBin: boolean) => {
      try {
        // Safety check
        const safetyCheck = SafetyChecks.validateDeletion(path);
        if (!safetyCheck.allowed) {
          return { error: safetyCheck.message };
        }

        await scannerService.deleteFolder(path, useRecycleBin);
        return { success: true, freedSpace: safetyCheck.size };
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
  },
  {
    channel: 'check-path-safety',
    handler: async (_event, path: string) => {
      return SafetyChecks.validateDeletion(path);
    },
  },
  {
    channel: 'open-folder',
    handler: async (_event, path: string) => {
      try {
        await require('child_process').exec(`explorer "${path}"`);
        return { success: true };
      } catch (error) {
        return { error: (error as Error).message };
      }
    },
  },
  {
    channel: 'show-delete-confirmation',
    handler: async (_event, path: string, size: number) => {
      const result = await dialog.showMessageBox({
        type: 'warning',
        title: 'Confirm Delete',
        message: `Are you sure you want to delete this folder?`,
        detail: `Path: ${path}\nSize: ${formatBytes(size)}\n\nThis action cannot be undone!`,
        buttons: ['Delete Permanently', 'Move to Recycle Bin', 'Cancel'],
        defaultId: 2,
        cancelId: 2,
      });

      return { buttonIndex: result.response };
    },
  },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}