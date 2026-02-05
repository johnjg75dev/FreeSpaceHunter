import React from 'react';
import { Settings, BarChart2, Menu } from 'lucide-react';

interface HeaderProps {
  onSettingsClick: () => void;
  onVisualizationClick: () => void;
  showVisualization: boolean;
}

export function Header({ onSettingsClick, onVisualizationClick, showVisualization }: HeaderProps) {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">📊</span>
          <span className="logo-text">FreeSpaceHunter</span>
        </div>
      </div>
      
      <div className="header-center">
        <button 
          className={`header-btn ${showVisualization ? 'active' : ''}`}
          onClick={onVisualizationClick}
          title="Toggle visualization"
        >
          <BarChart2 size={20} />
          <span>Visualization</span>
        </button>
      </div>
      
      <div className="header-right">
        <button 
          className="header-btn"
          onClick={onSettingsClick}
          title="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}