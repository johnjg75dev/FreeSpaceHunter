import { useState, useCallback, useEffect } from 'react';

interface ScanProgress {
  progress: number;
  foldersFound: number;
  currentPath: string;
  elapsedTime: number;
}

// Helper to check if Electron API is available
const isElectron = (): boolean => {
  return !!(window as any).electronAPI && !!(window as any).electronAPI.getDrives;
};

export function useScanProgress() {
  const [progress, setProgress] = useState(0);
  const [foldersFound, setFoldersFound] = useState(0);
  const [currentPath, setCurrentPath] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    // Check if Electron API is available
    const checkElectron = () => {
      const available = isElectron();
      setIsAvailable(available);
      if (!available) {
        console.log('Electron API not available - running in browser mode');
      }
    };
    checkElectron();
  }, []);

  useEffect(() => {
    // Set up real-time progress updates (only if Electron API is available)
    if (!isAvailable) return;

    const handleProgress = (_event: any, prog: number, found: number, path: string) => {
      setProgress(prog);
      setFoldersFound(found);
      setCurrentPath(path);
    };

    (window as any).electronAPI?.onScanProgress?.(handleProgress);
    (window as any).electronAPI?.onScanCompleted?.(() => {
      setProgress(100);
      setStartTime(null);
      setElapsedTime(0);
    });

    return () => {
      (window as any).electronAPI?.removeAllListeners?.('scan-progress');
      (window as any).electronAPI?.removeAllListeners?.('scan-completed');
    };
  }, [isAvailable]);

  useEffect(() => {
    // Update elapsed time
    let interval: NodeJS.Timeout;
    if (startTime) {
      interval = setInterval(() => {
        setElapsedTime(Date.now() - startTime);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [startTime]);

  const startScan = useCallback(async (drivePath: string) => {
    setStartTime(Date.now());
    setProgress(0);
    setFoldersFound(0);
    setCurrentPath(drivePath);
    setElapsedTime(0);
    
    if (isAvailable) {
      await (window as any).electronAPI?.startScan?.(drivePath);
    } else {
      // Simulate progress in browser mode for demo
      console.log('Browser mode: Would scan', drivePath);
      for (let i = 0; i <= 100; i += 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        setProgress(i);
        setFoldersFound(i * 10);
      }
    }
  }, [isAvailable]);

  const cancelScan = useCallback(async () => {
    if (isAvailable) {
      await (window as any).electronAPI?.cancelScan?.();
    }
    setProgress(0);
    setFoldersFound(0);
    setStartTime(null);
    setElapsedTime(0);
  }, [isAvailable]);

  return {
    progress,
    foldersFound,
    currentPath,
    elapsedTime,
    startScan,
    cancelScan,
    isElectronAvailable: isAvailable,
  };
}
