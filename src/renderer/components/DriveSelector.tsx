import React, { useState, useEffect } from 'react';
import { HardDrive, Play, Square } from 'lucide-react';

interface DriveInfo {
  device: string;
  mountpoint: string;
  size: number;
  available: number;
  used: number;
}

interface DriveSelectorProps {
  selectedDrive: string;
  onDriveChange: (drive: string) => void;
  onScan: () => void;
  isScanning: boolean;
}

// Helper to check if Electron API is available
const isElectron = (): boolean => {
  return !!(window as any).electronAPI && !!(window as any).electronAPI.getDrives;
};

export function DriveSelector({ selectedDrive, onDriveChange, onScan, isScanning }: DriveSelectorProps) {
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [isElectronAvailable, setIsElectronAvailable] = useState(false);

  useEffect(() => {
    const loadDrives = async () => {
      try {
        const electronAvailable = isElectron();
        setIsElectronAvailable(electronAvailable);
        
        if (electronAvailable) {
          const result = await (window as any).electronAPI?.getDrives?.();
          if (Array.isArray(result)) {
            setDrives(result);
          }
        } else {
          // Demo mode - show mock drives
          console.log('Browser mode: Using demo drive data');
          setDrives([
            { device: 'C:', mountpoint: 'C:\\', size: 500_000_000_000, available: 200_000_000_000, used: 300_000_000_000 },
            { device: 'D:', mountpoint: 'D:\\', size: 1_000_000_000_000, available: 800_000_000_000, used: 200_000_000_000 },
          ]);
          
          // Set default selection if not set
          if (!selectedDrive) {
            onDriveChange('C:\\');
          }
        }
      } catch (error) {
        console.error('Error loading drives:', error);
        // Fallback to demo data
        setDrives([
          { device: 'C:', mountpoint: 'C:\\', size: 500_000_000_000, available: 200_000_000_000, used: 300_000_000_000 },
        ]);
        if (!selectedDrive) {
          onDriveChange('C:\\');
        }
      }
    };
    loadDrives();
  }, [onDriveChange, selectedDrive]);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 GB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="drive-selector">
      <div className="drive-info">
        <HardDrive size={20} />
        <select 
          value={selectedDrive}
          onChange={(e) => onDriveChange(e.target.value)}
          disabled={isScanning}
          className="drive-select"
        >
          {drives.length > 0 ? (
            drives.map((drive) => (
              <option key={drive.mountpoint} value={drive.mountpoint}>
                {drive.device} - {formatBytes(drive.size)} ({formatBytes(drive.available)} available)
                {!isElectronAvailable ? ' (Demo)' : ''}
              </option>
            ))
          ) : (
            <option value="">No drives found</option>
          )}
        </select>
      </div>
      
      <button 
        className={`scan-btn ${isScanning ? 'scanning' : ''}`}
        onClick={isScanning ? undefined : onScan}
        disabled={isScanning}
      >
        {isScanning ? (
          <>
            <Square size={16} />
            <span>Scanning...</span>
          </>
        ) : (
          <>
            <Play size={16} />
            <span>Start Scan</span>
          </>
        )}
      </button>
    </div>
  );
}
