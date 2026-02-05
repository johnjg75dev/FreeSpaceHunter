import React, { useState } from 'react';
import { Folder, Trash2, ExternalLink, ChevronRight, ChevronDown } from 'lucide-react';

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

interface FolderListProps {
  folders: FolderData[];
  searchQuery: string;
  fileTypeFilter: string;
  onFolderClick: (folder: FolderData) => void;
  onDeleteClick: (folder: FolderData) => void;
  formatBytes: (bytes: number) => string;
}

export function FolderList({ 
  folders, 
  searchQuery, 
  fileTypeFilter,
  onFolderClick, 
  onDeleteClick,
  formatBytes 
}: FolderListProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'size' | 'name' | 'date'>('size');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const toggleExpanded = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const sortedFolders = [...folders].sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case 'size':
        comparison = a.size - b.size;
        break;
      case 'name':
        comparison = a.name.localeCompare(b.name);
        break;
      case 'date':
        comparison = new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime();
        break;
    }
    return sortOrder === 'desc' ? -comparison : comparison;
  });

  if (folders.length === 0) {
    return (
      <div className="folder-list-empty">
        <Folder size={48} />
        <p>No folders found</p>
        <p className="empty-hint">Start a scan to see your largest folders</p>
      </div>
    );
  }

  return (
    <div className="folder-list">
      <div className="folder-list-header">
        <div className="sort-controls">
          <span className="folder-count">{folders.length.toLocaleString()} folders</span>
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as any)}
            className="sort-select"
          >
            <option value="size">Sort by size</option>
            <option value="name">Sort by name</option>
            <option value="date">Sort by date</option>
          </select>
          <button 
            className="sort-order-btn"
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
          >
            {sortOrder === 'desc' ? '↓' : '↑'}
          </button>
        </div>
      </div>

      <div className="folder-list-items">
        {sortedFolders.map((folder) => (
          <div key={folder.path} className="folder-item">
            <div 
              className="folder-row"
              onClick={() => onFolderClick(folder)}
            >
              <button 
                className="expand-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpanded(folder.path);
                }}
              >
                {folder.children && folder.children.length > 0 ? (
                  expandedFolders.has(folder.path) ? 
                    <ChevronDown size={16} /> : 
                    <ChevronRight size={16} />
                ) : (
                  <span className="expand-placeholder" />
                )}
              </button>
              
              <Folder size={20} className="folder-icon" />
              
              <div className="folder-info">
                <span className="folder-name">{folder.name}</span>
                <span className="folder-path">{folder.path}</span>
              </div>
              
              <div className="folder-stats">
                <span className="folder-size">{formatBytes(folder.size)}</span>
                <span className="folder-counts">
                  {folder.fileCount.toLocaleString()} files
                </span>
              </div>
              
              <div className="folder-actions">
                <button 
                  className="action-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    (window as any).electronAPI.openFolder(folder.path);
                  }}
                  title="Open in Explorer"
                >
                  <ExternalLink size={16} />
                </button>
                <button 
                  className="action-btn delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteClick(folder);
                  }}
                  title="Delete folder"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            
            {expandedFolders.has(folder.path) && folder.children && folder.children.length > 0 && (
              <div className="folder-children">
                {folder.children.slice(0, 10).map((child) => (
                  <div key={child.path} className="folder-child">
                    <Folder size={16} className="child-icon" />
                    <span className="child-name">{child.name}</span>
                    <span className="child-size">{formatBytes(child.size)}</span>
                  </div>
                ))}
                {folder.children.length > 10 && (
                  <div className="child-more">
                    +{folder.children.length - 10} more subfolders
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}