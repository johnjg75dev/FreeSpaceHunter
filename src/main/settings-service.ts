import { app } from 'electron';
import { promises as fs } from 'fs';
import path from 'path';
import { AppSettings, DEFAULT_SETTINGS } from '../shared/types';

export class SettingsService {
  private settings: AppSettings;
  private settingsPath: string;

  constructor() {
    this.settingsPath = path.join(app.getPath('userData'), 'settings.json');
    this.settings = { ...DEFAULT_SETTINGS, excludeDirectories: [...DEFAULT_SETTINGS.excludeDirectories] };
  }

  async load(): Promise<AppSettings> {
    try {
      const raw = await fs.readFile(this.settingsPath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      this.settings = this.mergeSettings(parsed);
    } catch {
      await this.save(this.settings);
    }
    return this.settings;
  }

  getSettings(): AppSettings {
    return this.settings;
  }

  async updateSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
    this.settings = this.mergeSettings(partial);
    await this.save(this.settings);
    return this.settings;
  }

  private mergeSettings(partial?: Partial<AppSettings>): AppSettings {
    const merged: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...this.settings,
      ...partial,
    };

    merged.excludeDirectories = (partial?.excludeDirectories ?? this.settings.excludeDirectories ?? DEFAULT_SETTINGS.excludeDirectories)
      .filter((entry) => typeof entry === 'string')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);

    merged.childDisplayLimit = Number.isFinite(merged.childDisplayLimit) ? Math.max(0, Math.floor(merged.childDisplayLimit)) : DEFAULT_SETTINGS.childDisplayLimit;
    merged.exportMaxDepth = Number.isFinite(merged.exportMaxDepth) ? Math.max(0, Math.floor(merged.exportMaxDepth)) : DEFAULT_SETTINGS.exportMaxDepth;
    merged.exportMaxChildrenPerLevel = Number.isFinite(merged.exportMaxChildrenPerLevel)
      ? Math.max(0, Math.floor(merged.exportMaxChildrenPerLevel))
      : DEFAULT_SETTINGS.exportMaxChildrenPerLevel;

    merged.searchPresets = Array.isArray(merged.searchPresets) ? merged.searchPresets : DEFAULT_SETTINGS.searchPresets;

    return merged;
  }

  private async save(settings: AppSettings): Promise<void> {
    await fs.mkdir(path.dirname(this.settingsPath), { recursive: true });
    await fs.writeFile(this.settingsPath, JSON.stringify(settings, null, 2), 'utf-8');
  }
}
