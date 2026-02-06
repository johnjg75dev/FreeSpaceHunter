import { useState, useMemo, useEffect } from 'react';
import { matchFolder } from '../utils/search';
import { AdvancedSearchCriteria } from '../../shared/types';

interface FolderData {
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

const parseList = (value: string): string[] => {
  return value
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
};

const normalizePath = (value: string) => value.replace(/\//g, '\\').toLowerCase();

export function useFolderData(advancedSearch?: AdvancedSearchCriteria) {
  const [folders, setFolders] = useState<FolderData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState('all');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 250);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  // Filter folders based on search query, file type, and advanced criteria (recursive)
  const filteredFolders = useMemo(() => {
    const nameIncludes = advancedSearch ? parseList(advancedSearch.nameIncludes) : [];
    const nameExcludes = advancedSearch ? parseList(advancedSearch.nameExcludes) : [];
    const pathIncludes = advancedSearch ? parseList(advancedSearch.pathIncludes) : [];
    const pathExcludes = advancedSearch ? parseList(advancedSearch.pathExcludes) : [];
    const extIncludes = advancedSearch ? parseList(advancedSearch.extensionsInclude).map((ext) => ext.replace(/^\./, '')) : [];
    const extExcludes = advancedSearch ? parseList(advancedSearch.extensionsExclude).map((ext) => ext.replace(/^\./, '')) : [];
    const includeDirs = advancedSearch ? parseList(advancedSearch.includeDirectories).map(normalizePath) : [];
    const excludeDirs = advancedSearch ? parseList(advancedSearch.excludeDirectories).map(normalizePath) : [];
    const minSize = advancedSearch?.minSize ?? null;
    const maxSize = advancedSearch?.maxSize ?? null;
    const modifiedAfter = advancedSearch?.modifiedAfter ? new Date(advancedSearch.modifiedAfter).getTime() : null;
    const modifiedBefore = advancedSearch?.modifiedBefore ? new Date(advancedSearch.modifiedBefore).getTime() : null;
    const createdAfter = advancedSearch?.createdAfter ? new Date(advancedSearch.createdAfter).getTime() : null;
    const createdBefore = advancedSearch?.createdBefore ? new Date(advancedSearch.createdBefore).getTime() : null;

    const matchesCriteria = (folder: FolderData) => {
      const nameValue = folder.name.toLowerCase();
      const pathValue = folder.path.toLowerCase();
      const normalizedPath = normalizePath(folder.path);

      if (debouncedQuery) {
        const match = matchFolder(folder, debouncedQuery);
        if (!match.matched) return false;
      }

      if (fileTypeFilter !== 'all') {
        const fileTypes = Object.keys(folder.fileTypes || {});
        if (!fileTypes.some((type) => type.toLowerCase() === fileTypeFilter.toLowerCase())) {
          return false;
        }
      }

      if (nameIncludes.length && !nameIncludes.some((token) => nameValue.includes(token))) {
        return false;
      }
      if (nameExcludes.some((token) => nameValue.includes(token))) {
        return false;
      }
      if (pathIncludes.length && !pathIncludes.some((token) => pathValue.includes(token))) {
        return false;
      }
      if (pathExcludes.some((token) => pathValue.includes(token))) {
        return false;
      }
      if (includeDirs.length && !includeDirs.some((token) => normalizedPath.startsWith(token))) {
        return false;
      }
      if (excludeDirs.some((token) => normalizedPath.startsWith(token))) {
        return false;
      }
      if (minSize !== null && folder.size < minSize) {
        return false;
      }
      if (maxSize !== null && folder.size > maxSize) {
        return false;
      }
      if (modifiedAfter !== null) {
        const folderModified = new Date(folder.lastModified).getTime();
        if (folderModified < modifiedAfter) return false;
      }
      if (modifiedBefore !== null) {
        const folderModified = new Date(folder.lastModified).getTime();
        if (folderModified > modifiedBefore) return false;
      }
      if (createdAfter !== null) {
        const folderCreated = new Date(folder.createdAt || folder.lastModified).getTime();
        if (folderCreated < createdAfter) return false;
      }
      if (createdBefore !== null) {
        const folderCreated = new Date(folder.createdAt || folder.lastModified).getTime();
        if (folderCreated > createdBefore) return false;
      }
      if (extIncludes.length) {
        const hasInclude = extIncludes.some((ext) => folder.extensions && folder.extensions[ext]);
        if (!hasInclude) return false;
      }
      if (extExcludes.length) {
        const hasExclude = extExcludes.some((ext) => folder.extensions && folder.extensions[ext]);
        if (hasExclude) return false;
      }

      return true;
    };

    const filterTree = (nodes: FolderData[]): FolderData[] => {
      const result: FolderData[] = [];
      for (const node of nodes) {
        const filteredChildren = node.children && node.children.length > 0 ? filterTree(node.children) : [];
        if (matchesCriteria(node) || filteredChildren.length > 0) {
          result.push({ ...node, children: filteredChildren });
        }
      }
      return result;
    };

    return filterTree(folders);
  }, [folders, debouncedQuery, fileTypeFilter, advancedSearch]);

  // Group folders by file type for visualization
  const foldersByFileType = useMemo(() => {
    const groups: Record<string, FolderData[]> = {};
    
    folders.forEach(folder => {
      const dominantType = Object.entries(folder.fileTypes || {})
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Other';
      
      if (!groups[dominantType]) {
        groups[dominantType] = [];
      }
      groups[dominantType].push(folder);
    });

    return groups;
  }, [folders]);

  return {
    folders,
    setFolders,
    filteredFolders,
    searchQuery,
    setSearchQuery,
    searchQueryApplied: debouncedQuery,
    fileTypeFilter,
    setFileTypeFilter,
    foldersByFileType,
  };
}
