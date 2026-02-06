export interface FolderData {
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

export interface ScanProgress {
  isScanning: boolean;
  progress: number;
  foldersFound: number;
  currentPath: string;
  elapsedTime: number;
}

export interface DriveInfo {
  device: string;
  mountpoint: string;
  size: number;
  available: number;
  used: number;
}

export interface SafetyCheckResult {
  allowed: boolean;
  message: string;
  size: number;
  isSystemPath: boolean;
}

export interface AppSettings {
  excludeDirectories: string[];
  confirmDelete: boolean;
  showNotifications: boolean;
  theme: 'light' | 'dark';
  language: string;
  childDisplayLimit: number;
  exportMaxDepth: number;
  exportMaxChildrenPerLevel: number;
  searchPresets: SearchPreset[];
}

export const DEFAULT_EXCLUDED_DIRECTORIES = [
  'C:\\Windows',
  'C:\\Program Files',
  'C:\\Program Files (x86)',
  'C:\\ProgramData',
  'C:\\System Volume Information',
  'C:\\$Recycle.Bin',
];

export const DEFAULT_SETTINGS: AppSettings = {
  excludeDirectories: [...DEFAULT_EXCLUDED_DIRECTORIES],
  confirmDelete: true,
  showNotifications: true,
  theme: 'dark',
  language: 'en',
  childDisplayLimit: 0,
  exportMaxDepth: 0,
  exportMaxChildrenPerLevel: 0,
  searchPresets: [],
};

export interface AdvancedSearchCriteria {
  nameIncludes: string;
  nameExcludes: string;
  pathIncludes: string;
  pathExcludes: string;
  extensionsInclude: string;
  extensionsExclude: string;
  minSize: number | null;
  maxSize: number | null;
  modifiedAfter: string;
  modifiedBefore: string;
  createdAfter: string;
  createdBefore: string;
  includeDirectories: string;
  excludeDirectories: string;
}

export interface SearchPreset {
  id: string;
  name: string;
  criteria: AdvancedSearchCriteria;
}

export const DEFAULT_ADVANCED_SEARCH: AdvancedSearchCriteria = {
  nameIncludes: '',
  nameExcludes: '',
  pathIncludes: '',
  pathExcludes: '',
  extensionsInclude: '',
  extensionsExclude: '',
  minSize: null,
  maxSize: null,
  modifiedAfter: '',
  modifiedBefore: '',
  createdAfter: '',
  createdBefore: '',
  includeDirectories: '',
  excludeDirectories: '',
};

export type FileTypeFilter = 
  | 'all'
  | 'Images'
  | 'Videos'
  | 'Audio'
  | 'Documents'
  | 'Archives'
  | 'Code'
  | 'Executables'
  | 'Other';

export type SortBy = 'size' | 'name' | 'date';
export type SortOrder = 'asc' | 'desc';
