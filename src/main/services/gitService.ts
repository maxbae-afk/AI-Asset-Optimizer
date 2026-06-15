import simpleGit, { SimpleGit } from 'simple-git';
import * as fs from 'fs';
import * as path from 'path';

export class GitService {
  private git: SimpleGit | null = null;
  private isRepoVal: boolean = false;

  constructor(repoRoot: string) {
    try {
      if (fs.existsSync(path.join(repoRoot, '.git'))) {
        this.git = simpleGit(repoRoot);
        this.isRepoVal = true;
      }
    } catch (e) {
      console.warn('Simple-Git could not be initialized:', e);
      this.isRepoVal = false;
    }
  }

  /**
   * Check if repository is valid git repo
   */
  public isRepository(): boolean {
    return this.isRepoVal;
  }

  /**
   * Initializes a git repository for testing/demo purposes if it isn't already.
   */
  public static async initTestRepo(repoRoot: string): Promise<boolean> {
    try {
      const git = simpleGit(repoRoot);
      await git.init();
      return true;
    } catch (e) {
      console.error('Failed to init git repository:', e);
      return false;
    }
  }

  /**
   * Get dynamic file status map (filePath -> status)
   */
  public async getFileStatuses(): Promise<Map<string, 'added' | 'modified' | 'untracked' | 'clean'>> {
    const statusMap = new Map<string, 'added' | 'modified' | 'untracked' | 'clean'>();
    
    if (!this.git || !this.isRepoVal) {
      return statusMap;
    }

    try {
      const status = await this.git.status();
      
      // Tracked modifications
      status.modified.forEach(p => statusMap.set(p, 'modified'));
      status.created.forEach(p => statusMap.set(p, 'added'));
      status.not_added.forEach(p => statusMap.set(p, 'untracked'));
      // Default rest to clean
    } catch (e) {
      console.error('Failed to retrieve git status:', e);
    }

    return statusMap;
  }

  /**
   * Retrieves summary of local changes / diffs
   */
  public async getDiffSummary(): Promise<{ files: { path: string; changes: number; insertions: number; deletions: number }[]; summary: string }> {
    if (!this.git || !this.isRepoVal) {
      return { files: [], summary: "Not a Git Repository or Git is unavailable." };
    }

    try {
      const summary = await this.git.diffSummary();
      const diffString = await this.git.diff();
      
      const files = summary.files.map(f => {
        const fileObj = f as any;
        return {
          path: fileObj.file || '',
          changes: typeof fileObj.changes === 'number' ? fileObj.changes : 0,
          insertions: typeof fileObj.insertions === 'number' ? fileObj.insertions : 0,
          deletions: typeof fileObj.deletions === 'number' ? fileObj.deletions : 0
        };
      });

      return {
        files,
        summary: diffString || "No changes detected or clean status."
      };
    } catch (e) {
      console.error('Failed to get diff summary:', e);
      return { files: [], summary: `Error reading Git Diff: ${(e as Error).message}` };
    }
  }
}
