import React, { useState } from 'react';
import { X, Moon, Sun, Globe, Shield, Bell } from 'lucide-react';

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [language, setLanguage] = useState('en');
  const [confirmDelete, setConfirmDelete] = useState(true);
  const [showNotifications, setShowNotifications] = useState(true);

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
        </div>
        
        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}