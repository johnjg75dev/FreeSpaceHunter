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
      fileTypes: { 'Images': 450, 'Videos': 120, 'Archives': 89, 'Documents': 234, 'Code': 156, 'Other': 198 },
    },
    {
      path: 'C:\\Users\\John\\Documents',
      name: 'Documents',
      size: 2_345_000_000, // 2.3 GB
      fileCount: 892,
      folderCount: 12,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Documents': 567, 'Images': 45, 'Code': 189, 'Other': 91 },
    },
    {
      path: 'C:\\Users\\John\\Pictures',
      name: 'Pictures',
      size: 8_921_000_000, // 8.9 GB
      fileCount: 3421,
      folderCount: 8,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Images': 3200, 'Videos': 221 },
    },
    {
      path: 'C:\\Users\\John\\Videos',
      name: 'Videos',
      size: 45_672_000_000, // 45 GB
      fileCount: 156,
      folderCount: 5,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Videos': 156 },
    },
    {
      path: 'C:\\Users\\John\\Music',
      name: 'Music',
      size: 12_345_000_000, // 12 GB
      fileCount: 2341,
      folderCount: 2,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Audio': 2341 },
    },
    {
      path: 'C:\\Program Files\\Microsoft',
      name: 'Microsoft',
      size: 5_678_000_000, // 5.6 GB
      fileCount: 1234,
      folderCount: 45,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Executables': 567, 'Other': 667 },
    },
    {
      path: 'C:\\Program Files\\Adobe',
      name: 'Adobe',
      size: 8_234_000_000, // 8.2 GB
      fileCount: 2345,
      folderCount: 34,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Executables': 890, 'Other': 1455 },
    },
    {
      path: 'C:\\Windows\\System32',
      name: 'System32',
      size: 6_789_000_000, // 6.7 GB
      fileCount: 5678,
      folderCount: 123,
      children: [],
      lastModified: new Date(),
      fileTypes: { 'Executables': 3456, 'Other': 2222 },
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
  
  const { progress, foldersFound, currentPath, elapsedTime, startScan, cancelScan } = useScanProgress();
  const { folders, setFolders, searchQuery, setSearchQuery, fileTypeFilter, setFileTypeFilter } = useFolderData();

  // Check if running in Electron
  useEffect(() => {
    setIsElectronAvailable(isElectron());
  }, []);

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
    
    if (isElectronAvailable) {
      try {
        await (window as any).electronAPI?.startScan?.(selectedDrive);
      } catch (error) {
        console.error('Error starting scan:', error);
        setIsScanning(false);
      }
    } else {
      // Demo mode - simulate scan
      console.log('Demo mode: Simulating scan of', selectedDrive);
      
      const demoFolders = generateDemoFolders();
      let currentProgress = 0;
      
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        currentProgress += 10;
        if (currentProgress <= 100) {
          startScan(selectedDrive); // This will update progress state
        }
        
        if (currentProgress >= 100) {
          clearInterval(progressInterval);
          setFolders(demoFolders);
          setIsScanning(false);
        }
      }, 300);
    }
  }, [selectedDrive, isElectronAvailable, setFolders, startScan]);

  // Handle scan cancel
  const handleCancel = useCallback(async () => {
    if (isElectronAvailable) {
      await (window as any).electronAPI?.cancelScan?.();
    }
    setIsScanning(false);
  }, [isElectronAvailable]);

  // Handle folder click to expand
  const handleFolderClick = useCallback((folder: FolderData) => {
    console.log('Clicked folder:', folder.path);
  }, []);

  // Handle delete request
  const handleDeleteRequest = useCallback(async (folder: FolderData) => {
    if (isElectronAvailable) {
      try {
        const result = await (window as any).electronAPI?.showDeleteConfirmation?.(folder.path, folder.size);
        
        if (result?.buttonIndex === 0) {
          await (window as any).electronAPI?.deleteFolder?.(folder.path, false);
        } else if (result?.buttonIndex === 1) {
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
        onVisualizationClick={() => setShowVisualization(!showVisualization)}
        showVisualization={showVisualization}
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
        
        <div className="content-area">
          <div className="folders-panel">
            <StatsPanel 
              totalFolders={folders.length}
              totalSize={folders.reduce((sum, f) => sum + f.size, 0)}
              searchQuery={searchQuery}
            />
            
            <FolderList 
              folders={folders}
              searchQuery={searchQuery}
              fileTypeFilter={fileTypeFilter}
              onFolderClick={handleFolderClick}
              onDeleteClick={handleDeleteRequest}
              formatBytes={formatBytes}
            />
          </div>
          
          {showVisualization && (
            <VisualizationPanel 
              folders={folders}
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
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;