import React, { useState, useEffect, useCallback } from 'react';
import { useScanProgress } from './hooks/useScanProgress';
import { useFolderData } from './hooks/useFolderData';
import { DriveSelector } from './components/DriveSelector';
import { SearchBar } from './components/SearchBar';
import { FilterPanel } from './components/FilterPanel';
import { FolderList } from './components/FolderList';
import { ProgressBar } from './components/ProgressBar';
import { DeleteDialog } from './components/DeleteDialog';
import { SettingsPanel } from './components/SettingsPanel';
import { VisualizationPanel } from './components/VisualizationPanel';
import { Header } from './components/Header';
import { StatsPanel } from './components/StatsPanel';
import { AdvancedSearchCriteria, AppSettings, DEFAULT_ADVANCED_SEARCH, DEFAULT_SETTINGS, SearchPreset } from '../shared/types';
import { AdvancedSearchPanel } from './components/AdvancedSearchPanel';
import { SelectionBar } from './components/SelectionBar';
import { BulkDeleteDialog } from './components/BulkDeleteDialog';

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

// Helper to check if Electron API is available
const isElectron = (): boolean => {
  return !!(window as any).electronAPI && !!(window as any).electronAPI.getDrives;
};

// Demo data for browser mode
const generateDemoFolders = (): FolderData[] => {
  return [
    {
      path: 'C:\\Users\\John\\Downloads',
      name: 'Downloads',
      size: 15_734_000_000, // 15 GB
      fileCount: 1247,
      folderCount: 3,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Images': 450, 'Videos': 120, 'Archives': 89, 'Documents': 234, 'Code': 156, 'Other': 198 },
      extensions: { 'zip': 42, 'png': 210, 'mp4': 45, 'pdf': 80 },
    },
    {
      path: 'C:\\Users\\John\\Documents',
      name: 'Documents',
      size: 2_345_000_000, // 2.3 GB
      fileCount: 892,
      folderCount: 12,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Documents': 567, 'Images': 45, 'Code': 189, 'Other': 91 },
      extensions: { 'docx': 120, 'pdf': 85, 'xlsx': 22 },
    },
    {
      path: 'C:\\Users\\John\\Pictures',
      name: 'Pictures',
      size: 8_921_000_000, // 8.9 GB
      fileCount: 3421,
      folderCount: 8,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Images': 3200, 'Videos': 221 },
      extensions: { 'jpg': 2100, 'png': 900 },
    },
    {
      path: 'C:\\Users\\John\\Videos',
      name: 'Videos',
      size: 45_672_000_000, // 45 GB
      fileCount: 156,
      folderCount: 5,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Videos': 156 },
      extensions: { 'mp4': 130, 'mkv': 26 },
    },
    {
      path: 'C:\\Users\\John\\Music',
      name: 'Music',
      size: 12_345_000_000, // 12 GB
      fileCount: 2341,
      folderCount: 2,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Audio': 2341 },
      extensions: { 'mp3': 2200, 'flac': 141 },
    },
    {
      path: 'C:\\Program Files\\Microsoft',
      name: 'Microsoft',
      size: 5_678_000_000, // 5.6 GB
      fileCount: 1234,
      folderCount: 45,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Executables': 567, 'Other': 667 },
      extensions: { 'exe': 210, 'dll': 320 },
    },
    {
      path: 'C:\\Program Files\\Adobe',
      name: 'Adobe',
      size: 8_234_000_000, // 8.2 GB
      fileCount: 2345,
      folderCount: 34,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Executables': 890, 'Other': 1455 },
      extensions: { 'exe': 420, 'dll': 510 },
    },
    {
      path: 'C:\\Windows\\System32',
      name: 'System32',
      size: 6_789_000_000, // 6.7 GB
      fileCount: 5678,
      folderCount: 123,
      children: [],
      lastModified: new Date(),
      createdAt: new Date(),
      fileTypes: { 'Executables': 3456, 'Other': 2222 },
      extensions: { 'dll': 1200, 'sys': 400 },
    },
  ];
};

function App() {
  const [selectedDrive, setSelectedDrive] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [folderToDelete, setFolderToDelete] = useState<FolderData | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showVisualization, setShowVisualization] = useState(false);
  const [isElectronAvailable, setIsElectronAvailable] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showScanComplete, setShowScanComplete] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [advancedSearch, setAdvancedSearch] = useState<AdvancedSearchCriteria>(DEFAULT_ADVANCED_SEARCH);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [visualizationMode, setVisualizationMode] = useState<'all' | 'selection'>('all');
  
  const { progress, foldersFound, currentPath, elapsedTime, startScan, cancelScan } = useScanProgress();
  const { folders, setFolders, filteredFolders, searchQuery, searchQueryApplied, setSearchQuery, fileTypeFilter, setFileTypeFilter } = useFolderData(advancedSearch);

  // Check if running in Electron
  useEffect(() => {
    setIsElectronAvailable(isElectron());
  }, []);

  useEffect(() => {
    if (!isElectronAvailable) return;
    (async () => {
      const loaded = await (window as any).electronAPI?.getSettings?.();
      if (loaded) {
        setSettings(loaded);
      }
    })();
  }, [isElectronAvailable]);

  useEffect(() => {
    if (!folders.length) {
      setSelectedPaths(new Set());
      return;
    }
    const validPaths = new Set<string>();
    const collect = (nodes: FolderData[]) => {
      for (const node of nodes) {
        validPaths.add(node.path);
        if (node.children && node.children.length > 0) {
          collect(node.children);
        }
      }
    };
    collect(folders);
    setSelectedPaths((prev) => {
      const next = new Set<string>();
      prev.forEach((path) => {
        if (validPaths.has(path)) {
          next.add(path);
        }
      });
      return next;
    });
  }, [folders]);

  useEffect(() => {
    if (!isElectronAvailable) return;

    const handleFolderUpdate = (updated: FolderData[]) => {
      setFolders(updated || []);
    };

    const handleScanCompleted = () => {
      setIsScanning(false);
      if (settings.showNotifications) {
        setShowScanComplete(true);
        setTimeout(() => setShowScanComplete(false), 3500);
      }
    };

    (window as any).electronAPI?.onFolderUpdate?.(handleFolderUpdate);
    (window as any).electronAPI?.onScanCompleted?.(handleScanCompleted);

    return () => {
      (window as any).electronAPI?.removeAllListeners?.('folder-update');
      (window as any).electronAPI?.removeAllListeners?.('scan-completed');
    };
  }, [isElectronAvailable, setFolders, settings.showNotifications]);

  const { pathMap, parentMap } = React.useMemo(() => {
    const map = new Map<string, FolderData>();
    const parents = new Map<string, string | null>();
    const walk = (nodes: FolderData[], parent: string | null) => {
      for (const node of nodes) {
        map.set(node.path, node);
        parents.set(node.path, parent);
        if (node.children && node.children.length > 0) {
          walk(node.children, node.path);
        }
      }
    };
    walk(folders, null);
    return { pathMap: map, parentMap: parents };
  }, [folders]);

  const selectionState = React.useMemo(() => {
    const state = new Map<string, { checked: boolean; indeterminate: boolean }>();

    const walk = (node: FolderData): { total: number; selected: number } => {
      let total = 1;
      let selected = selectedPaths.has(node.path) ? 1 : 0;
      if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          const childState = walk(child);
          total += childState.total;
          selected += childState.selected;
        }
      }
      const checked = selected > 0 && selected === total;
      const indeterminate = selected > 0 && selected < total;
      state.set(node.path, { checked, indeterminate });
      return { total, selected };
    };

    for (const root of folders) {
      walk(root);
    }

    return state;
  }, [folders, selectedPaths]);

  const selectedRootPaths = React.useMemo(() => {
    const roots: string[] = [];
    selectedPaths.forEach((path) => {
      let parent = parentMap.get(path) || null;
      let hasSelectedAncestor = false;
      while (parent) {
        if (selectedPaths.has(parent)) {
          hasSelectedAncestor = true;
          break;
        }
        parent = parentMap.get(parent) || null;
      }
      if (!hasSelectedAncestor) {
        roots.push(path);
      }
    });
    return roots;
  }, [selectedPaths, parentMap]);

  const selectedFolders = React.useMemo(() => {
    return selectedRootPaths
      .map((path) => pathMap.get(path))
      .filter((folder): folder is FolderData => !!folder);
  }, [selectedRootPaths, pathMap]);

  const selectedTotals = React.useMemo(() => {
    let totalSize = 0;
    for (const folder of selectedFolders) {
      totalSize += folder.size;
    }
    return {
      count: selectedPaths.size,
      roots: selectedFolders.length,
      size: totalSize,
    };
  }, [selectedFolders, selectedPaths]);

  // Load drives on mount - removed duplicate load, handled by DriveSelector
  useEffect(() => {
    if (!isElectronAvailable && !selectedDrive) {
      // In demo mode, set default drive
      setSelectedDrive('C:\\');
    }
  }, [isElectronAvailable, selectedDrive]);

  // Handle scan start
  const handleScan = useCallback(async () => {
    if (!selectedDrive) return;
    
    setIsScanning(true);
    setFolders([]);
    setShowScanComplete(false);
    
    if (isElectronAvailable) {
      try {
        await startScan(selectedDrive);
      } catch (error) {
        console.error('Error starting scan:', error);
        setIsScanning(false);
      }
    } else {
      // Demo mode - simulate scan
      console.log('Demo mode: Simulating scan of', selectedDrive);
      
      const demoFolders = generateDemoFolders();
      await startScan(selectedDrive);
      setFolders(demoFolders);
      setIsScanning(false);
    }
  }, [selectedDrive, isElectronAvailable, setFolders, startScan]);

  // Handle scan cancel
  const handleCancel = useCallback(async () => {
    if (isElectronAvailable) {
      await cancelScan();
    }
    setIsScanning(false);
  }, [isElectronAvailable, cancelScan]);

  // Handle folder click to expand
  const handleFolderClick = useCallback((folder: FolderData) => {
    console.log('Clicked folder:', folder.path);
  }, []);

  // Handle delete request
  const handleDeleteRequest = useCallback(async (folder: FolderData) => {
    if (isElectronAvailable) {
      try {
        if (settings.confirmDelete) {
          const result = await (window as any).electronAPI?.showDeleteConfirmation?.(folder.path, folder.size);
          
          if (result?.buttonIndex === 0) {
            await (window as any).electronAPI?.deleteFolder?.(folder.path, false);
          } else if (result?.buttonIndex === 1) {
            await (window as any).electronAPI?.deleteFolder?.(folder.path, true);
          }
        } else {
          await (window as any).electronAPI?.deleteFolder?.(folder.path, true);
        }
        
        handleScan();
      } catch (error) {
        console.error('Error deleting folder:', error);
      }
    } else {
      // Demo mode - just show the dialog
      setShowDeleteDialog(true);
      setFolderToDelete(folder);
    }
  }, [isElectronAvailable, handleScan]);

  const handleToggleSelect = useCallback((folder: FolderData) => {
    const collect = (node: FolderData, acc: string[]) => {
      acc.push(node.path);
      if (node.children && node.children.length > 0) {
        node.children.forEach((child) => collect(child, acc));
      }
    };

    setSelectedPaths((prev) => {
      const next = new Set(prev);
      const paths: string[] = [];
      const target = pathMap.get(folder.path) || folder;
      collect(target, paths);
      const shouldSelect = !prev.has(folder.path);
      paths.forEach((path) => {
        if (shouldSelect) {
          next.add(path);
        } else {
          next.delete(path);
        }
      });
      return next;
    });
  }, [pathMap]);

  const handleClearSelection = useCallback(() => {
    setSelectedPaths(new Set());
    setVisualizationMode('all');
  }, []);

  const handleExportReport = useCallback(async () => {
    if (!isElectronAvailable) return;
    const result = await (window as any).electronAPI?.exportReport?.();
    if (result?.error) {
      console.error('Export failed:', result.error);
    }
  }, [isElectronAvailable]);

  const handleBulkDelete = useCallback(async (useRecycleBin: boolean) => {
    if (!isElectronAvailable) return;
    try {
      for (const folder of selectedFolders) {
        await (window as any).electronAPI?.deleteFolder?.(folder.path, useRecycleBin);
      }
      setSelectedPaths(new Set());
      setShowBulkDeleteDialog(false);
      handleScan();
    } catch (error) {
      console.error('Error deleting selected folders:', error);
    }
  }, [isElectronAvailable, selectedFolders, handleScan]);

  // Format bytes to human readable
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="app">
      {!isElectronAvailable && (
        <div className="demo-banner" style={{
          background: 'linear-gradient(90deg, #f59e0b, #d97706)',
          color: 'white',
          padding: '8px 16px',
          textAlign: 'center',
          fontSize: '14px',
          fontWeight: '500',
        }}>
          Demo Mode - Run with Electron for full functionality
        </div>
      )}
      
      <Header 
        onSettingsClick={() => setShowSettings(true)}
        onVisualizationClick={() => {
          setShowVisualization(!showVisualization);
          setVisualizationMode('all');
        }}
        showVisualization={showVisualization}
        onExportClick={handleExportReport}
        exportDisabled={folders.length === 0}
      />
      
      <main className="main-content">
        <div className="top-panel">
          <DriveSelector 
            selectedDrive={selectedDrive}
            onDriveChange={setSelectedDrive}
            onScan={handleScan}
            isScanning={isScanning}
          />
          
          <SearchBar 
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search folders..."
          />
          
          <FilterPanel 
            selectedFilter={fileTypeFilter}
            onFilterChange={setFileTypeFilter}
          />

          <button
            className="advanced-btn"
            onClick={() => setShowAdvancedSearch(true)}
          >
            Advanced
          </button>
        </div>
        
        {isScanning && (
          <ProgressBar 
            progress={progress}
            foldersFound={foldersFound}
            currentPath={currentPath}
            elapsedTime={elapsedTime}
            onCancel={handleCancel}
          />
        )}

        {showScanComplete && (
          <div className="scan-complete-banner">
            Scan completed. Results are ready.
          </div>
        )}
        
        <div className="content-area">
          <div className="folders-panel">
            <StatsPanel 
              totalFolders={folders.length}
              totalSize={folders.reduce((sum, f) => sum + f.size, 0)}
              visibleFolders={filteredFolders.length}
              visibleSize={filteredFolders.reduce((sum, f) => sum + f.size, 0)}
              largestFolder={folders[0] || null}
              searchQuery={searchQuery}
            />

            {selectedTotals.count > 0 && (
              <SelectionBar
                selectedCount={selectedTotals.count}
                selectedRoots={selectedTotals.roots}
                selectedSize={selectedTotals.size}
                onClear={handleClearSelection}
                onDelete={() => setShowBulkDeleteDialog(true)}
                onVisualize={() => {
                  if (visualizationMode === 'selection') {
                    setVisualizationMode('all');
                    setShowVisualization(true);
                  } else {
                    setShowVisualization(true);
                    setVisualizationMode('selection');
                  }
                }}
                visualizationMode={visualizationMode}
              />
            )}
            
            <FolderList 
              folders={filteredFolders}
              searchQuery={searchQueryApplied}
              fileTypeFilter={fileTypeFilter}
              onFolderClick={handleFolderClick}
              onDeleteClick={handleDeleteRequest}
              formatBytes={formatBytes}
              childDisplayLimit={settings.childDisplayLimit}
              selectionState={selectionState}
              onToggleSelect={handleToggleSelect}
            />
          </div>
          
          {showVisualization && (
            <VisualizationPanel 
              folders={visualizationMode === 'selection' ? selectedFolders : filteredFolders}
              formatBytes={formatBytes}
            />
          )}
        </div>
      </main>
      
      {showDeleteDialog && folderToDelete && (
        <DeleteDialog 
          folder={folderToDelete}
          formatBytes={formatBytes}
          onConfirm={async (useRecycleBin) => {
            if (isElectronAvailable) {
              await (window as any).electronAPI?.deleteFolder?.(folderToDelete.path, useRecycleBin);
            }
            setShowDeleteDialog(false);
            setFolderToDelete(null);
            handleScan();
          }}
          onCancel={() => {
            setShowDeleteDialog(false);
            setFolderToDelete(null);
          }}
        />
      )}
      
      {showSettings && (
        <SettingsPanel 
          settings={settings}
          onSave={async (updated) => {
            setSettings(updated);
            if (isElectronAvailable) {
              await (window as any).electronAPI?.saveSettings?.(updated);
            }
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showAdvancedSearch && (
        <AdvancedSearchPanel
          criteria={advancedSearch}
          presets={settings.searchPresets}
          onApply={(criteria) => {
            setAdvancedSearch(criteria);
            setShowAdvancedSearch(false);
          }}
          onSavePreset={(preset) => {
            const updatedPresets = [...settings.searchPresets, preset];
            const updatedSettings = { ...settings, searchPresets: updatedPresets };
            setSettings(updatedSettings);
            if (isElectronAvailable) {
              (window as any).electronAPI?.saveSettings?.(updatedSettings);
            }
          }}
          onDeletePreset={(id) => {
            const updatedPresets = settings.searchPresets.filter((preset) => preset.id !== id);
            const updatedSettings = { ...settings, searchPresets: updatedPresets };
            setSettings(updatedSettings);
            if (isElectronAvailable) {
              (window as any).electronAPI?.saveSettings?.(updatedSettings);
            }
          }}
          onClose={() => setShowAdvancedSearch(false)}
        />
      )}

      {showBulkDeleteDialog && (
        <BulkDeleteDialog
          selectedCount={selectedTotals.roots}
          totalSize={selectedTotals.size}
          onCancel={() => setShowBulkDeleteDialog(false)}
          onConfirm={(useRecycleBin) => handleBulkDelete(useRecycleBin)}
        />
      )}
    </div>
  );
}

export default App;
