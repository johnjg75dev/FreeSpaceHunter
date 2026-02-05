import React, { useMemo } from 'react';
import * as d3 from 'd3';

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

interface VisualizationPanelProps {
  folders: FolderData[];
  formatBytes: (bytes: number) => string;
}

export function VisualizationPanel({ folders, formatBytes }: VisualizationPanelProps) {
  const data = useMemo(() => {
    // Transform folder data for treemap
    const transformData = (folders: FolderData[]) => {
      return {
        name: 'root',
        children: folders.map(f => ({
          name: f.name,
          value: f.size,
          path: f.path,
          fileCount: f.fileCount,
          folderCount: f.folderCount,
          fileTypes: f.fileTypes,
        }))
      };
    };
    
    return transformData(folders);
  }, [folders]);

  const totalSize = useMemo(() => {
    return folders.reduce((sum, f) => sum + f.size, 0);
  }, [folders]);

  const colorScale = d3.scaleOrdinal(d3.schemeCategory10);

  return (
    <div className="visualization-panel">
      <div className="viz-header">
        <h3>Disk Usage Visualization</h3>
        <span className="viz-total">
          Total: {formatBytes(totalSize)}
        </span>
      </div>
      
      <div className="viz-content">
        {folders.length === 0 ? (
          <div className="viz-empty">
            No data to visualize. Start a scan first.
          </div>
        ) : (
          <div className="treemap-container">
            {/* Simple bar chart visualization */}
            <div className="bar-chart">
              {folders.slice(0, 15).map((folder, index) => {
                const percentage = (folder.size / totalSize) * 100;
                return (
                  <div 
                    key={folder.path} 
                    className="bar-item"
                    style={{ '--bar-color': colorScale(index.toString()) } as React.CSSProperties}
                  >
                    <div className="bar-label">
                      <span className="bar-name">{folder.name}</span>
                      <span className="bar-size">{formatBytes(folder.size)}</span>
                    </div>
                    <div className="bar-track">
                      <div 
                        className="bar-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="bar-percentage">{percentage.toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
            
            {/* File type breakdown */}
            <div className="file-type-breakdown">
              <h4>File Types Distribution</h4>
              <div className="type-list">
                {Object.entries(
                  folders.reduce((acc, f) => {
                    Object.entries(f.fileTypes || {}).forEach(([type, count]) => {
                      acc[type] = (acc[type] || 0) + count;
                    });
                    return acc;
                  }, {} as Record<string, number>)
                )
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 10)
                  .map(([type, count]) => (
                    <div key={type} className="type-item">
                      <span 
                        className="type-color"
                        style={{ backgroundColor: colorScale(type) }}
                      />
                      <span className="type-name">{type}</span>
                      <span className="type-count">{count.toLocaleString()}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}