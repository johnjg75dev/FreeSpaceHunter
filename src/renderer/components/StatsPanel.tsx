import React from 'react';
import { Folder, PieChart } from 'lucide-react';

interface StatsPanelProps {
  totalFolders: number;
  totalSize: number;
  searchQuery: string;
}

export function StatsPanel({ totalFolders, totalSize, searchQuery }: StatsPanelProps) {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="stats-panel">
      <div className="stat-item">
        <Folder size={20} />
        <span className="stat-value">{totalFolders.toLocaleString()}</span>
        <span className="stat-label">Folders</span>
      </div>
      
      <div className="stat-item">
        <PieChart size={20} />
        <span className="stat-value">{formatBytes(totalSize)}</span>
        <span className="stat-label">Total Size</span>
      </div>
      
      {searchQuery && (
        <div className="search-badge">
          Searching: "{searchQuery}"
        </div>
      )}
    </div>
  );
}