import React, { useState } from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';

interface FolderData {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  folderCount: number;
  createdAt?: Date;
  lastModified?: Date;
  fileTypes?: Record<string, number>;
  extensions?: Record<string, number>;
}

interface DeleteDialogProps {
  folder: FolderData;
  formatBytes: (bytes: number) => string;
  onConfirm: (useRecycleBin: boolean) => void;
  onCancel: () => void;
}

export function DeleteDialog({ folder, formatBytes, onConfirm, onCancel }: DeleteDialogProps) {
  const [deleteOption, setDeleteOption] = useState<'recycle' | 'permanent'>('recycle');

  const handleConfirm = () => {
    onConfirm(deleteOption === 'recycle');
  };

  const isLarge = folder.size > 1024 * 1024 * 1024; // > 1GB

  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog delete-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <Trash2 size={24} className="delete-icon" />
          <h2>Confirm Delete</h2>
        </div>
        
        <div className="dialog-body">
          <p className="delete-warning">
            Are you sure you want to delete this folder?
          </p>
          
          <div className="folder-details">
            <div className="detail-row">
              <span className="detail-label">Name:</span>
              <span className="detail-value">{folder.name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Path:</span>
              <span className="detail-value">{folder.path}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Size:</span>
              <span className="detail-value">{formatBytes(folder.size)}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Files:</span>
              <span className="detail-value">{folder.fileCount.toLocaleString()}</span>
            </div>
          </div>
          
          {isLarge && (
            <div className="large-delete-warning">
              <AlertTriangle size={20} />
              <span>This folder is larger than 1GB</span>
            </div>
          )}
          
          <div className="delete-options">
            <label className={`delete-option ${deleteOption === 'recycle' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="deleteOption"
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
                name="deleteOption"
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
          <button 
            className="btn btn-danger" 
            onClick={handleConfirm}
          >
            <Trash2 size={16} />
            {deleteOption === 'recycle' ? 'Move to Recycle Bin' : 'Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}
