import React, { useState } from 'react';
import { X, Moon, Sun, Globe, Shield, Bell, FolderMinus, Plus } from 'lucide-react';
import { AppSettings } from '../../shared/types';

interface SettingsPanelProps {
  onClose: () => void;
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
}

export function SettingsPanel({ onClose, settings, onSave }: SettingsPanelProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>(settings.theme);
  const [language, setLanguage] = useState(settings.language);
  const [confirmDelete, setConfirmDelete] = useState(settings.confirmDelete);
  const [showNotifications, setShowNotifications] = useState(settings.showNotifications);
  const [excludeDirectories, setExcludeDirectories] = useState<string[]>(settings.excludeDirectories);
  const [newExclude, setNewExclude] = useState('');
  const [childDisplayLimit, setChildDisplayLimit] = useState(settings.childDisplayLimit);
  const [exportMaxDepth, setExportMaxDepth] = useState(settings.exportMaxDepth);
  const [exportMaxChildrenPerLevel, setExportMaxChildrenPerLevel] = useState(settings.exportMaxChildrenPerLevel);

  const handleAddExclude = () => {
    const value = newExclude.trim();
    if (!value || excludeDirectories.includes(value)) return;
    setExcludeDirectories([...excludeDirectories, value]);
    setNewExclude('');
  };

  const handleRemoveExclude = (path: string) => {
    setExcludeDirectories(excludeDirectories.filter((entry) => entry !== path));
  };

  const handleSave = () => {
    onSave({
      ...settings,
      theme,
      language,
      confirmDelete,
      showNotifications,
      excludeDirectories,
      childDisplayLimit,
      exportMaxDepth,
      exportMaxChildrenPerLevel,
    });
    onClose();
  };

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        
        <div className="settings-content">
          <section className="settings-section">
            <h3>
              <Moon size={18} />
              Appearance
            </h3>
            
            <div className="setting-item">
              <label>Theme</label>
              <div className="theme-options">
                <button 
                  className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  <Moon size={16} />
                  Dark
                </button>
                <button 
                  className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => setTheme('light')}
                >
                  <Sun size={16} />
                  Light
                </button>
              </div>
            </div>
          </section>
          
          <section className="settings-section">
            <h3>
              <Globe size={18} />
              Language
            </h3>
            
            <div className="setting-item">
              <label>Select Language</label>
              <select 
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="language-select"
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="zh">中文</option>
              </select>
            </div>
          </section>
          
          <section className="settings-section">
            <h3>
              <Shield size={18} />
              Safety
            </h3>
            
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.checked)}
                />
                <span>Confirm before deleting folders</span>
              </label>
            </div>
          </section>

          <section className="settings-section">
            <h3>
              <FolderMinus size={18} />
              Scan Exclusions
            </h3>

            <p className="settings-hint">
              These folders are skipped during scans. Removing them may expose system files. Only remove them if you know what you're doing.
            </p>

            <div className="exclusion-input">
              <input
                type="text"
                value={newExclude}
                onChange={(e) => setNewExclude(e.target.value)}
                placeholder="Add a folder path to exclude"
              />
              <button className="btn btn-secondary" onClick={handleAddExclude}>
                <Plus size={16} />
                Add
              </button>
            </div>

            <div className="exclusion-list">
              {excludeDirectories.length === 0 && (
                <div className="exclusion-empty">No excluded folders.</div>
              )}
              {excludeDirectories.map((path) => (
                <div key={path} className="exclusion-item">
                  <span>{path}</span>
                  <button className="icon-btn" onClick={() => handleRemoveExclude(path)} title="Remove exclusion">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
          
          <section className="settings-section">
            <h3>
              <Bell size={18} />
              Notifications
            </h3>
            
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={showNotifications}
                  onChange={(e) => setShowNotifications(e.target.checked)}
                />
                <span>Show scan completion notifications</span>
              </label>
            </div>
          </section>

          <section className="settings-section">
            <h3>
              <Shield size={18} />
              List Display
            </h3>

            <div className="setting-item">
              <label>Max children per folder (0 = show all)</label>
              <input
                type="number"
                min="0"
                value={childDisplayLimit}
                onChange={(e) => setChildDisplayLimit(Math.max(0, Number(e.target.value)))}
                className="settings-input"
              />
            </div>
          </section>

          <section className="settings-section">
            <h3>
              <Shield size={18} />
              Export
            </h3>

            <div className="setting-item">
              <label>Export depth (0 = no limit)</label>
              <input
                type="number"
                min="0"
                value={exportMaxDepth}
                onChange={(e) => setExportMaxDepth(Math.max(0, Number(e.target.value)))}
                className="settings-input"
              />
            </div>
            <div className="setting-item">
              <label>Max children per level (0 = no limit)</label>
              <input
                type="number"
                min="0"
                value={exportMaxChildrenPerLevel}
                onChange={(e) => setExportMaxChildrenPerLevel(Math.max(0, Number(e.target.value)))}
                className="settings-input"
              />
            </div>
          </section>
        </div>
        
        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
