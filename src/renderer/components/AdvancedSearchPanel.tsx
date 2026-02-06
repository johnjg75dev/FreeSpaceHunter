import React, { useEffect, useMemo, useState } from 'react';
import { X, Save, Search } from 'lucide-react';
import { AdvancedSearchCriteria, DEFAULT_ADVANCED_SEARCH, SearchPreset } from '../../shared/types';

interface AdvancedSearchPanelProps {
  criteria: AdvancedSearchCriteria;
  presets: SearchPreset[];
  onApply: (criteria: AdvancedSearchCriteria) => void;
  onSavePreset: (preset: SearchPreset) => void;
  onDeletePreset: (id: string) => void;
  onClose: () => void;
}

const SIZE_UNITS = [
  { label: 'Bytes', value: 1 },
  { label: 'KB', value: 1024 },
  { label: 'MB', value: 1024 * 1024 },
  { label: 'GB', value: 1024 * 1024 * 1024 },
];

const splitSize = (bytes: number | null) => {
  if (!bytes || bytes <= 0) {
    return { value: '', unit: SIZE_UNITS[2].value };
  }
  const unit = bytes >= SIZE_UNITS[3].value ? SIZE_UNITS[3].value : bytes >= SIZE_UNITS[2].value ? SIZE_UNITS[2].value : SIZE_UNITS[1].value;
  return { value: (bytes / unit).toFixed(2).replace(/\.00$/, ''), unit };
};

const toBytes = (value: string, unit: number): number | null => {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * unit);
};

export function AdvancedSearchPanel({ criteria, presets, onApply, onSavePreset, onDeletePreset, onClose }: AdvancedSearchPanelProps) {
  const [draft, setDraft] = useState<AdvancedSearchCriteria>(criteria);
  const [presetName, setPresetName] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');

  const minSizeInitial = useMemo(() => splitSize(criteria.minSize), [criteria.minSize]);
  const maxSizeInitial = useMemo(() => splitSize(criteria.maxSize), [criteria.maxSize]);

  const [minSizeValue, setMinSizeValue] = useState<string>(minSizeInitial.value);
  const [minSizeUnit, setMinSizeUnit] = useState<number>(minSizeInitial.unit);
  const [maxSizeValue, setMaxSizeValue] = useState<string>(maxSizeInitial.value);
  const [maxSizeUnit, setMaxSizeUnit] = useState<number>(maxSizeInitial.unit);

  useEffect(() => {
    setDraft(criteria);
    const min = splitSize(criteria.minSize);
    const max = splitSize(criteria.maxSize);
    setMinSizeValue(min.value);
    setMinSizeUnit(min.unit);
    setMaxSizeValue(max.value);
    setMaxSizeUnit(max.unit);
  }, [criteria]);

  const handleApply = () => {
    onApply({
      ...draft,
      minSize: toBytes(minSizeValue, minSizeUnit),
      maxSize: toBytes(maxSizeValue, maxSizeUnit),
    });
  };

  const handlePresetSelect = (id: string) => {
    setSelectedPresetId(id);
    const preset = presets.find((item) => item.id === id);
    if (preset) {
      setDraft(preset.criteria);
      const min = splitSize(preset.criteria.minSize);
      const max = splitSize(preset.criteria.maxSize);
      setMinSizeValue(min.value);
      setMinSizeUnit(min.unit);
      setMaxSizeValue(max.value);
      setMaxSizeUnit(max.unit);
    }
  };

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    const id = (crypto as any)?.randomUUID?.() || `${Date.now()}`;
    const criteria: AdvancedSearchCriteria = {
      ...draft,
      minSize: toBytes(minSizeValue, minSizeUnit),
      maxSize: toBytes(maxSizeValue, maxSizeUnit),
    };
    onSavePreset({ id, name: presetName.trim(), criteria });
    setPresetName('');
  };

  const handleClear = () => {
    setDraft(DEFAULT_ADVANCED_SEARCH);
    setMinSizeValue('');
    setMaxSizeValue('');
    setSelectedPresetId('');
  };

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel advanced-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Advanced Search</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="settings-content advanced-content">
          <section className="settings-section">
            <h3>
              <Search size={18} />
              Text Filters
            </h3>

            <div className="advanced-grid">
              <label>
                Name includes
                <input
                  type="text"
                  value={draft.nameIncludes}
                  onChange={(e) => setDraft({ ...draft, nameIncludes: e.target.value })}
                  placeholder="e.g. backup, photos"
                />
              </label>
              <label>
                Name excludes
                <input
                  type="text"
                  value={draft.nameExcludes}
                  onChange={(e) => setDraft({ ...draft, nameExcludes: e.target.value })}
                  placeholder="e.g. temp, cache"
                />
              </label>
              <label>
                Path includes
                <input
                  type="text"
                  value={draft.pathIncludes}
                  onChange={(e) => setDraft({ ...draft, pathIncludes: e.target.value })}
                  placeholder="e.g. Users\\John"
                />
              </label>
              <label>
                Path excludes
                <input
                  type="text"
                  value={draft.pathExcludes}
                  onChange={(e) => setDraft({ ...draft, pathExcludes: e.target.value })}
                  placeholder="e.g. AppData, Temp"
                />
              </label>
              <label>
                Extensions include
                <input
                  type="text"
                  value={draft.extensionsInclude}
                  onChange={(e) => setDraft({ ...draft, extensionsInclude: e.target.value })}
                  placeholder="e.g. .zip, .psd"
                />
              </label>
              <label>
                Extensions exclude
                <input
                  type="text"
                  value={draft.extensionsExclude}
                  onChange={(e) => setDraft({ ...draft, extensionsExclude: e.target.value })}
                  placeholder="e.g. .tmp, .log"
                />
              </label>
            </div>
          </section>

          <section className="settings-section">
            <h3>Size & Dates</h3>
            <div className="advanced-grid">
              <label>
                Min size
                <div className="size-input">
                  <input
                    type="number"
                    min="0"
                    value={minSizeValue}
                    onChange={(e) => setMinSizeValue(e.target.value)}
                  />
                  <select value={minSizeUnit} onChange={(e) => setMinSizeUnit(Number(e.target.value))}>
                    {SIZE_UNITS.map((unit) => (
                      <option key={unit.label} value={unit.value}>{unit.label}</option>
                    ))}
                  </select>
                </div>
              </label>
              <label>
                Max size
                <div className="size-input">
                  <input
                    type="number"
                    min="0"
                    value={maxSizeValue}
                    onChange={(e) => setMaxSizeValue(e.target.value)}
                  />
                  <select value={maxSizeUnit} onChange={(e) => setMaxSizeUnit(Number(e.target.value))}>
                    {SIZE_UNITS.map((unit) => (
                      <option key={unit.label} value={unit.value}>{unit.label}</option>
                    ))}
                  </select>
                </div>
              </label>
              <label>
                Modified after
                <input
                  type="date"
                  value={draft.modifiedAfter}
                  onChange={(e) => setDraft({ ...draft, modifiedAfter: e.target.value })}
                />
              </label>
              <label>
                Modified before
                <input
                  type="date"
                  value={draft.modifiedBefore}
                  onChange={(e) => setDraft({ ...draft, modifiedBefore: e.target.value })}
                />
              </label>
              <label>
                Created after
                <input
                  type="date"
                  value={draft.createdAfter}
                  onChange={(e) => setDraft({ ...draft, createdAfter: e.target.value })}
                />
              </label>
              <label>
                Created before
                <input
                  type="date"
                  value={draft.createdBefore}
                  onChange={(e) => setDraft({ ...draft, createdBefore: e.target.value })}
                />
              </label>
            </div>
          </section>

          <section className="settings-section">
            <h3>Include / Exclude Directories</h3>
            <div className="advanced-grid">
              <label>
                Include directories
                <input
                  type="text"
                  value={draft.includeDirectories}
                  onChange={(e) => setDraft({ ...draft, includeDirectories: e.target.value })}
                  placeholder="e.g. D:\\Projects"
                />
              </label>
              <label>
                Exclude directories
                <input
                  type="text"
                  value={draft.excludeDirectories}
                  onChange={(e) => setDraft({ ...draft, excludeDirectories: e.target.value })}
                  placeholder="e.g. C:\\Windows"
                />
              </label>
            </div>
          </section>

          <section className="settings-section">
            <h3>Presets</h3>
            <div className="preset-row">
              <select value={selectedPresetId} onChange={(e) => handlePresetSelect(e.target.value)}>
                <option value="">Select a preset</option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>{preset.name}</option>
                ))}
              </select>
              <button
                className="btn btn-secondary"
                onClick={() => selectedPresetId && onDeletePreset(selectedPresetId)}
                disabled={!selectedPresetId}
              >
                Delete
              </button>
            </div>
            <div className="preset-row">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name"
              />
              <button className="btn btn-secondary" onClick={handleSavePreset}>
                <Save size={16} />
                Save Preset
              </button>
            </div>
          </section>
        </div>

        <div className="settings-footer">
          <button className="btn btn-secondary" onClick={handleClear}>
            Clear
          </button>
          <button className="btn btn-primary" onClick={handleApply}>
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
