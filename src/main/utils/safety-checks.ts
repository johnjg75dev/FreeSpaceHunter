export interface SafetyCheckResult {
  allowed: boolean;
  message: string;
  size: number;
  isSystemPath: boolean;
}

export class SafetyChecks {
  private static readonly PROTECTED_PATHS = [
    /^[A-Za-z]:\\Windows$/i,
    /^[A-Za-z]:\\Program Files$/i,
    /^[A-Za-z]:\\Program Files \(x86\)$/i,
    /^[A-Za-z]:\\ProgramData$/i,
    /^[A-Za-z]:\\Users\\(Public|Default|Default User|All Users)$/i,
    /^[A-Za-z]:\\System Volume Information$/i,
    /^[A-Za-z]:\\$Recycle.Bin$/i,
    /^[A-Za-z]:\\AppData\\(Local|LocalLow|Roaming)\\Microsoft\\Windows$/i,
  ];

  private static readonly WARN_PATHS = [
    /^[A-Za-z]:\\Users\\[^\\]+$/i, // User home directories
    /^[A-Za-z]:\\ProgramData\\Microsoft$/i,
  ];

  static validateDeletion(path: string): SafetyCheckResult {
    const normalizedPath = path.replace(/\//g, '\\').replace(/\\\\+/g, '\\');
    
    // Check for protected paths
    for (const pattern of this.PROTECTED_PATHS) {
      if (pattern.test(normalizedPath)) {
        return {
          allowed: false,
          message: `Cannot delete system folder: ${path}\n\nThis is a protected system directory that is essential for Windows operation.`,
          size: 0,
          isSystemPath: true,
        };
      }
    }

    // Check for warning paths
    for (const pattern of this.WARN_PATHS) {
      if (pattern.test(normalizedPath)) {
        return {
          allowed: true,
          message: `Warning: You are about to delete a potentially important folder.\n\nPath: ${path}\n\nAre you sure you want to continue?`,
          size: 0,
          isSystemPath: false,
        };
      }
    }

    return {
      allowed: true,
      message: 'Deletion is safe',
      size: 0,
      isSystemPath: false,
    };
  }

  static isPathDangerous(path: string): boolean {
    const result = this.validateDeletion(path);
    return !result.allowed;
  }

  static shouldShowWarning(path: string): boolean {
    const normalizedPath = path.replace(/\//g, '\\').replace(/\\\\+/g, '\\');
    
    for (const pattern of this.WARN_PATHS) {
      if (pattern.test(normalizedPath)) {
        return true;
      }
    }
    return false;
  }

  static getProtectedPatterns(): RegExp[] {
    return [...this.PROTECTED_PATHS];
  }
}