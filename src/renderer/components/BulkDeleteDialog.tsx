import React, { useState } from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';

interface BulkDeleteDialogProps {
  selectedCount: number;
  totalSize: number;
  onConfirm: (useRecycleBin: boolean) => void;
  onCancel: () => void;
}

export function BulkDeleteDialog({ selectedCount, totalSize, onConfirm, onCancel }: BulkDeleteDialogProps) {
  const [deleteOption, setDeleteOption] = useState<'recycle' | 'permanent'>('recycle');

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog delete-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <Trash2 size={24} className="delete-icon" />
          <h2>Delete Selected Folders</h2>
        </div>

        <div className="dialog-body">
          <p className="delete-warning">
            You are about to delete {selectedCount.toLocaleString()} folders.
          </p>

          <div className="folder-details">
            <div className="detail-row">
              <span className="detail-label">Count:</span>
              <span className="detail-value">{selectedCount.toLocaleString()}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Total Size:</span>
              <span className="detail-value">{formatBytes(totalSize)}</span>
            </div>
          </div>

          {totalSize > 1024 * 1024 * 1024 && (
            <div className="large-delete-warning">
              <AlertTriangle size={20} />
              <span>This selection is larger than 1GB</span>
            </div>
          )}

          <div className="delete-options">
            <label className={`delete-option ${deleteOption === 'recycle' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="bulkDeleteOption"
                value="recycle"
                checked={deleteOption === 'recycle'}
                onChange={() => setDeleteOption('recycle')}
              />
              <div className="option-content">
                <span className="option-title">Move to Recycle Bin</span>
                <span className="option-desc">Easier to recover if you change your mind</span>
              </div>
            </label>

            <label className={`delete-option ${deleteOption === 'permanent' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="bulkDeleteOption"
                value="permanent"
                checked={deleteOption === 'permanent'}
                onChange={() => setDeleteOption('permanent')}
              />
              <div className="option-content">
                <span className="option-title">Delete Permanently</span>
                <span className="option-desc">Cannot be recovered - frees up space immediately</span>
              </div>
            </label>
          </div>
        </div>

        <div className="dialog-footer">
          <button className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={() => onConfirm(deleteOption === 'recycle')}>
            <Trash2 size={16} />
            {deleteOption === 'recycle' ? 'Move to Recycle Bin' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}
