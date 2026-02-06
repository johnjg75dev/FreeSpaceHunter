import React from 'react';
import { Folder, PieChart, Crown } from 'lucide-react';

interface StatsPanelProps {
  totalFolders: number;
  totalSize: number;
  visibleFolders: number;
  visibleSize: number;
  largestFolder: { name: string; size: number } | null;
  searchQuery: string;
}

export function StatsPanel({ totalFolders, totalSize, visibleFolders, visibleSize, largestFolder, searchQuery }: StatsPanelProps) {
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
        <div className="stat-details">
          <span className="stat-value">{visibleFolders.toLocaleString()}</span>
          <span className="stat-label">Shown</span>
          <span className="stat-sub">of {totalFolders.toLocaleString()}</span>
        </div>
      </div>
      
      <div className="stat-item">
        <PieChart size={20} />
        <div className="stat-details">
          <span className="stat-value">{formatBytes(visibleSize)}</span>
          <span className="stat-label">Shown Size</span>
          <span className="stat-sub">of {formatBytes(totalSize)}</span>
        </div>
      </div>

      <div className="stat-item">
        <Crown size={20} />
        <div className="stat-details">
          <span className="stat-value">
            {largestFolder ? formatBytes(largestFolder.size) : '—'}
          </span>
          <span className="stat-label">
            {largestFolder ? largestFolder.name : 'Largest'}
          </span>
        </div>
      </div>
      
      {searchQuery && (
        <div className="search-badge">
          Searching: "{searchQuery}"
        </div>
      )}
    </div>
  );
}
