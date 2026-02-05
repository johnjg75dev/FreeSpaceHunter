import React from 'react';
import { X } from 'lucide-react';

interface ProgressBarProps {
  progress: number;
  foldersFound: number;
  currentPath: string;
  elapsedTime: number;
  onCancel: () => void;
}

export function ProgressBar({ progress, foldersFound, currentPath, elapsedTime, onCancel }: ProgressBarProps) {
  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="progress-container">
      <div className="progress-header">
        <span className="progress-text">
          Scanning... {progress.toFixed(1)}%
        </span>
        <span className="progress-stats">
          {foldersFound.toLocaleString()} folders found • {formatTime(elapsedTime)}
        </span>
        <button 
          className="progress-cancel"
          onClick={onCancel}
          aria-label="Cancel scan"
        >
          <X size={16} />
        </button>
      </div>
      
      <div className="progress-bar">
        <div 
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>
      
      <div className="progress-path">
        {currentPath}
      </div>
    </div>
  );
}