import React from 'react';
import { Filter } from 'lucide-react';

interface FilterPanelProps {
  selectedFilter: string;
  onFilterChange: (filter: string) => void;
}

const FILE_TYPES = [
  { value: 'all', label: 'All Types' },
  { value: 'Images', label: 'Images' },
  { value: 'Videos', label: 'Videos' },
  { value: 'Audio', label: 'Audio' },
  { value: 'Documents', label: 'Documents' },
  { value: 'Archives', label: 'Archives' },
  { value: 'Code', label: 'Code' },
  { value: 'Executables', label: 'Executables' },
  { value: 'Other', label: 'Other' },
];

export function FilterPanel({ selectedFilter, onFilterChange }: FilterPanelProps) {
  return (
    <div className="filter-panel">
      <Filter size={18} />
      <select
        value={selectedFilter}
        onChange={(e) => onFilterChange(e.target.value)}
        className="filter-select"
      >
        {FILE_TYPES.map((type) => (
          <option key={type.value} value={type.value}>
            {type.label}
          </option>
        ))}
      </select>
    </div>
  );
}