import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Folder, Trash2, ExternalLink, ChevronRight, ChevronDown, Copy } from 'lucide-react';
import { getHighlightParts } from '../utils/search';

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

interface FolderListProps {
  folders: FolderData[];
  searchQuery: string;
  fileTypeFilter: string;
  onFolderClick: (folder: FolderData) => void;
  onDeleteClick: (folder: FolderData) => void;
  formatBytes: (bytes: number) => string;
  childDisplayLimit: number;
  selectionState: Map<string, { checked: boolean; indeterminate: boolean }>;
  onToggleSelect: (folder: FolderData) => void;
}

export function FolderList({ 
  folders, 
  searchQuery, 
  fileTypeFilter,
  onFolderClick, 
  onDeleteClick,
  formatBytes,
  childDisplayLimit,
  selectionState,
  onToggleSelect
}: FolderListProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<'size' | 'name' | 'date'>('size');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const listRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  const ROW_HEIGHT = 68;

  const toggleExpanded = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const sortNodes = (nodes: FolderData[]) => {
    return [...nodes].sort((a, b) => {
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
  };

  const flattenedFolders = useMemo(() => {
    const rows: Array<{ folder: FolderData; depth: number }> = [];

    const walk = (nodes: FolderData[], depth: number) => {
      const sorted = sortNodes(nodes);
      const limited = childDisplayLimit > 0 ? sorted.slice(0, childDisplayLimit) : sorted;
      for (const node of limited) {
        rows.push({ folder: node, depth });
        if (expandedFolders.has(node.path) && node.children && node.children.length > 0) {
          walk(node.children, depth + 1);
        }
      }
    };

    walk(folders, 0);
    return rows;
  }, [folders, expandedFolders, sortBy, sortOrder, childDisplayLimit]);

  useEffect(() => {
    const element = listRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      if (!entries.length) return;
      setViewportHeight(entries[0].contentRect.height);
    });

    observer.observe(element);
    setViewportHeight(element.clientHeight);
    return () => observer.disconnect();
  }, []);

  const handleScroll = () => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      if (listRef.current) {
        setScrollTop(listRef.current.scrollTop);
      }
      rafRef.current = null;
    });
  };

  const effectiveHeight = viewportHeight || listRef.current?.clientHeight || 0;
  const totalHeight = flattenedFolders.length * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT));
  const endIndex = Math.min(
    flattenedFolders.length - 1,
    Math.ceil((scrollTop + effectiveHeight) / ROW_HEIGHT)
  );
  const visibleFolders = flattenedFolders.slice(startIndex, endIndex + 1);
  const topSpacer = startIndex * ROW_HEIGHT;
  const bottomSpacer = Math.max(0, totalHeight - (endIndex + 1) * ROW_HEIGHT);

  const renderHighlighted = (text: string) => {
    const parts = getHighlightParts(text, searchQuery);
    return parts.map((part, index) => (
      part.highlight ? (
        <mark key={index} className="highlight">{part.text}</mark>
      ) : (
        <span key={index}>{part.text}</span>
      )
    ));
  };

  if (folders.length === 0) {
    return (
      <div className="folder-list-empty">
        <Folder size={48} />
        <p>No folders found</p>
        <p className="empty-hint">Start a scan to see your largest folders</p>
      </div>
    );
  }

  const SelectionCheckbox = ({ checked, indeterminate, onChange }: { checked: boolean; indeterminate: boolean; onChange: () => void }) => {
    const ref = useRef<HTMLInputElement | null>(null);
    useEffect(() => {
      if (ref.current) {
        ref.current.indeterminate = indeterminate;
      }
    }, [indeterminate]);

    return (
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        onClick={(e) => e.stopPropagation()}
      />
    );
  };

  return (
    <div className="folder-list">
      <div className="folder-list-header">
        <div className="sort-controls">
          <span className="folder-count">{flattenedFolders.length.toLocaleString()} folders</span>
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

      <div className="folder-list-items" ref={listRef} onScroll={handleScroll}>
        {topSpacer > 0 && <div style={{ height: topSpacer }} />}
        {visibleFolders.map(({ folder, depth }) => {
          const state = selectionState.get(folder.path) || { checked: false, indeterminate: false };
          const indent = 12 + depth * 16;

          return (
          <div key={folder.path} className="folder-item">
            <div 
              className="folder-row"
              onClick={() => onFolderClick(folder)}
              style={{ paddingLeft: `${indent}px` }}
            >
              <SelectionCheckbox
                checked={state.checked}
                indeterminate={state.indeterminate}
                onChange={() => onToggleSelect(folder)}
              />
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
                <span className="folder-name">{renderHighlighted(folder.name)}</span>
                <span className="folder-path">{renderHighlighted(folder.path)}</span>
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
                    navigator.clipboard?.writeText(folder.path);
                  }}
                  title="Copy path"
                >
                  <Copy size={16} />
                </button>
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
          </div>
        )})}
        {bottomSpacer > 0 && <div style={{ height: bottomSpacer }} />}
      </div>
    </div>
  );
}
