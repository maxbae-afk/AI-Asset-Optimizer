import * as fs from 'fs';
import * as path from 'path';

export class BackupService {
  private backupDir: string;
  private backupBaseRoot: string;

  constructor(repoRoot: string) {
    this.backupBaseRoot = this.resolveBackupBaseRoot(repoRoot);
    this.backupDir = path.join(this.backupBaseRoot, '.asset-optimizer-backup');
  }

  /**
   * Keep backups outside the assets folder when the selected scan root is
   * inside assets/**. This prevents backup files from becoming build assets.
   */
  private resolveBackupBaseRoot(repoRoot: string): string {
    const resolvedRoot = path.resolve(repoRoot);
    const parts = resolvedRoot.split(path.sep);
    const assetsIndex = parts.findIndex((part) => part.toLowerCase() === 'assets');

    if (assetsIndex > 0) {
      return parts.slice(0, assetsIndex).join(path.sep);
    }

    return resolvedRoot;
  }

  /**
   * Initializes backup directory structure
   */
  public ensureBackupDir(): string {
    if (!fs.existsSync(this.backupDir)) {
      fs.mkdirSync(this.backupDir, { recursive: true });
    }
    return this.backupDir;
  }

  /**
   * Backups a file maintaining its relative path structure.
   * Returns the backup file path.
   */
  public backupFile(repoRoot: string, filePath: string): string {
    this.ensureBackupDir();
    const relativePath = path.relative(this.backupBaseRoot, filePath);
    const backupDest = path.join(this.backupDir, relativePath);

    // Ensure the nested backup directories exist
    fs.mkdirSync(path.dirname(backupDest), { recursive: true });

    // Only backup if the backup doesn't exist, to preserve the absolute original
    if (!fs.existsSync(backupDest)) {
      fs.copyFileSync(filePath, backupDest);
    }

    return backupDest;
  }

  public getBackupDirectory(): string {
    return this.backupDir;
  }
}
