import { useState, useCallback, useMemo } from 'react';

interface FolderData {
  path: string;
  name: string;
  size: number;
  fileCount: number;
  folderCount: number;
  children: FolderData[];
  lastModified: Date;
  fileTypes: Record<string, number>;
}

export function useFolderData() {
  const [folders, setFolders] = useState<FolderData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState('all');

  // Filter folders based on search query and file type filter
  const filteredFolders = useMemo(() => {
    let result = folders;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(folder => 
        folder.name.toLowerCase().includes(query) ||
        folder.path.toLowerCase().includes(query)
      );
    }

    // Filter by file type
    if (fileTypeFilter !== 'all') {
      result = result.filter(folder => {
        // Show folder if it contains the selected file type
        const fileTypes = Object.keys(folder.fileTypes || {});
        return fileTypes.some(type => 
          type.toLowerCase() === fileTypeFilter.toLowerCase()
        );
      });
    }

    return result;
  }, [folders, searchQuery, fileTypeFilter]);

  // Sort folders by size (largest first)
  const sortedFolders = useMemo(() => {
    return [...filteredFolders].sort((a, b) => b.size - a.size);
  }, [filteredFolders]);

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
    filteredFolders: sortedFolders,
    searchQuery,
    setSearchQuery,
    fileTypeFilter,
    setFileTypeFilter,
    foldersByFileType,
  };
}