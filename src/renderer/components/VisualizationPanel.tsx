import React, { useMemo } from 'react';
import { TreemapChart } from '../visualizations/TreemapChart';
import { SunburstChart } from '../visualizations/SunburstChart';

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

interface VisualizationPanelProps {
  folders: FolderData[];
  formatBytes: (bytes: number) => string;
}

export function VisualizationPanel({ folders, formatBytes }: VisualizationPanelProps) {
  const totalSize = useMemo(() => {
    return folders.reduce((sum, f) => sum + f.size, 0);
  }, [folders]);

  const typeColors = [
    '#4f46e5',
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#22c55e',
    '#0ea5e9',
    '#a855f7',
    '#f97316',
    '#14b8a6',
    '#eab308',
  ];

  const hierarchyData = useMemo(() => {
    const buildNode = (folder: FolderData) => ({
      name: folder.name,
      path: folder.path,
      size: folder.size,
      children: folder.children && folder.children.length > 0
        ? folder.children.map(buildNode)
        : undefined,
    });

    const root = {
      name: 'Root',
      path: 'root',
      size: totalSize,
      children: folders.map(buildNode),
    };

    const pruneDepth = (node: any, depth: number, maxDepth: number): any => {
      if (!node.children || depth >= maxDepth) {
        return { ...node, children: undefined };
      }
      return {
        ...node,
        children: node.children.map((child: any) => pruneDepth(child, depth + 1, maxDepth)),
      };
    };

    return pruneDepth(root, 0, 4);
  }, [folders, totalSize]);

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
            <div className="viz-section">
              <h4>Treemap</h4>
              <TreemapChart data={hierarchyData} formatBytes={formatBytes} />
            </div>

            <div className="viz-section">
              <h4>Sunburst</h4>
              <SunburstChart data={hierarchyData} formatBytes={formatBytes} />
            </div>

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
                  .map(([type, count], index) => (
                    <div key={type} className="type-item">
                      <span
                        className="type-color"
                        style={{ backgroundColor: typeColors[index % typeColors.length] }}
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
