import React from 'react';
import { Trash2, EyeOff, Eye, XCircle } from 'lucide-react';

interface SelectionBarProps {
  selectedCount: number;
  selectedRoots: number;
  selectedSize: number;
  visualizationMode: 'all' | 'selection';
  onDelete: () => void;
  onClear: () => void;
  onVisualize: () => void;
}

export function SelectionBar({
  selectedCount,
  selectedRoots,
  selectedSize,
  visualizationMode,
  onDelete,
  onClear,
  onVisualize,
}: SelectionBarProps) {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="selection-bar">
      <div className="selection-info">
        <strong>{selectedRoots.toLocaleString()}</strong> root folders selected
        <span>({selectedCount.toLocaleString()} total nodes)</span>
        <span className="selection-size">{formatBytes(selectedSize)}</span>
      </div>
      <div className="selection-actions">
        <button className="btn btn-secondary" onClick={onVisualize}>
          {visualizationMode === 'selection' ? <EyeOff size={16} /> : <Eye size={16} />}
          {visualizationMode === 'selection' ? 'Show All' : 'Visualize Selection'}
        </button>
        <button className="btn btn-danger" onClick={onDelete}>
          <Trash2 size={16} />
          Delete Selected
        </button>
        <button className="btn btn-secondary" onClick={onClear}>
          <XCircle size={16} />
          Clear
        </button>
      </div>
    </div>
  );
}
