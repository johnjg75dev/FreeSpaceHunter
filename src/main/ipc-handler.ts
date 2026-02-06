import { dialog } from 'electron';
import { promises as fs } from 'fs';
import { ScannerService } from './scanner-service';
import { SafetyChecks } from './utils/safety-checks';
import { SettingsService } from './settings-service';

const scannerService = new ScannerService();
const settingsService = new SettingsService();
settingsService.load().catch((error) => console.error('Failed to load settings:', error));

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
    channel: 'get-settings',
    handler: async () => {
      return settingsService.getSettings();
    },
  },
  {
    channel: 'save-settings',
    handler: async (_event, settings) => {
      return settingsService.updateSettings(settings);
    },
  },
  {
    channel: 'start-scan',
    handler: async (event, drivePath: string) => {
      try {
        const settings = settingsService.getSettings();
        let lastFolderUpdate = 0;

        scannerService.startScan(
          drivePath,
          (progress, foldersFound, currentPath) => {
            event.sender.send('scan-progress', progress, foldersFound, currentPath);

            const now = Date.now();
            if (now - lastFolderUpdate > 500) {
              lastFolderUpdate = now;
              event.sender.send('folder-update', scannerService.getFolderData());
            }
          },
          { excludeDirectories: settings.excludeDirectories }
        ).then(() => {
          event.sender.send('folder-update', scannerService.getFolderData());
          event.sender.send('scan-completed');
        }).catch((error) => {
          if ((error as Error).name !== 'AbortError') {
            console.error('Scan failed:', error);
          }
          event.sender.send('scan-completed');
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
    channel: 'export-report',
    handler: async () => {
      try {
        const result = await dialog.showSaveDialog({
          title: 'Export Scan Report',
          defaultPath: 'FreeSpaceHunter-Report.csv',
          filters: [{ name: 'CSV', extensions: ['csv'] }],
        });

        if (result.canceled || !result.filePath) {
          return { canceled: true };
        }

        const settings = settingsService.getSettings();
        const root = scannerService.getRootData();
        if (!root) {
          return { error: 'No scan data available to export.' };
        }

        const maxDepth = settings.exportMaxDepth || 0;
        const maxChildren = settings.exportMaxChildrenPerLevel || 0;
        const lines = ['Depth,Path,Name,SizeBytes,FileCount,FolderCount'];

        const sortChildren = (children: typeof root.children) => {
          return [...children].sort((a, b) => b.size - a.size);
        };

        const walk = (node: typeof root, depth: number) => {
          if (maxDepth > 0 && depth > maxDepth) {
            return;
          }

          const row = [
            depth,
            `"${node.path.replace(/"/g, '""')}"`,
            `"${node.name.replace(/"/g, '""')}"`,
            node.size,
            node.fileCount,
            node.folderCount,
          ].join(',');
          lines.push(row);

          if (!node.children || node.children.length === 0) return;
          const sortedChildren = sortChildren(node.children);
          const limited = maxChildren > 0 ? sortedChildren.slice(0, maxChildren) : sortedChildren;
          for (const child of limited) {
            walk(child as typeof root, depth + 1);
          }
        };

        walk(root, 0);

        await fs.writeFile(result.filePath, lines.join('\n'), 'utf-8');
        return { success: true, filePath: result.filePath };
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
