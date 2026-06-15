import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import { OptimizationParams, OptimizationResult } from '../../shared/types';
import { BackupService } from './backupService';

export class AudioOptimizer {
  private repoRoot: string;
  private backupService: BackupService;

  constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
    this.backupService = new BackupService(this.repoRoot);
  }

  /**
   * Resolve a working FFmpeg binary. Never fake audio compression because that
   * creates corrupted assets that can still look "smaller" in reports.
   */
  private getFfmpegPath(): string | null {
    const candidates = [
      process.env.FFMPEG_PATH,
      ffmpegStatic,
      'ffmpeg'
    ].filter(Boolean) as string[];

    for (const candidate of candidates) {
      try {
        execFileSync(candidate, ['-version'], { stdio: 'ignore' });
        return candidate;
      } catch (e) {
        // Try the next candidate.
      }
    }

    return null;
  }

  private getCodecArgs(targetFormat: string): string[] {
    if (targetFormat === 'ogg') {
      return ['-c:a', 'libvorbis'];
    }

    if (targetFormat === 'opus') {
      return ['-c:a', 'libopus', '-vbr', 'on', '-compression_level', '10'];
    }

    if (targetFormat === 'mp3') {
      return ['-c:a', 'libmp3lame'];
    }

    return [];
  }

  private restoreOriginal(backupPath: string | undefined, filePath: string) {
    if (!backupPath || !fs.existsSync(backupPath)) {
      return;
    }

    try {
      fs.copyFileSync(backupPath, filePath);
    } catch (e) {
      console.error(`Audio rollback failed for ${filePath}:`, e);
    }
  }

  /**
   * Optimizes a single audio asset (MP3/WAV/OGG).
   */
  public async optimize(filePath: string, params: OptimizationParams): Promise<OptimizationResult> {
    const originalSize = fs.statSync(filePath).size;
    let backupPath: string | undefined;

    try {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Audio file does not exist: ${filePath}`);
      }

      // 1. BACK UP THE ORIGINAL AUDIO FILE REQUIRED
      backupPath = this.backupService.backupFile(this.repoRoot, filePath);

      const ext = path.extname(filePath).toLowerCase();
      const targetFormat = params.targetFormat ? params.targetFormat.toLowerCase() : ext.replace('.', '');
      const bitrate = params.bitrate || '128k';
      const ffmpegPath = this.getFfmpegPath();

      if (!ffmpegPath) {
        return {
          path: filePath,
          success: false,
          originalSize,
          optimizedSize: originalSize,
          savedBytes: 0,
          backupPath,
          error: 'FFmpeg is not available. Install ffmpeg or keep ffmpeg-static installed before optimizing audio.'
        };
      }

      // Decide target filepath
      const dir = path.dirname(filePath);
      const nameWithoutExt = path.basename(filePath, ext);
      const destPath = path.join(dir, `${nameWithoutExt}.${targetFormat}`);

      const args = [
        '-y',
        '-i',
        backupPath,
        ...this.getCodecArgs(targetFormat),
        '-b:a',
        bitrate,
        destPath
      ];

      execFileSync(ffmpegPath, args, { stdio: 'ignore' });

      if (destPath !== filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      const optimizedSize = fs.statSync(destPath).size;
      const savedBytes = originalSize - optimizedSize;

      return {
        path: destPath,
        success: true,
        originalSize,
        optimizedSize,
        savedBytes,
        backupPath
      };

    } catch (e) {
      console.error(`Failed to optimize audio at ${filePath}:`, e);
      this.restoreOriginal(backupPath, filePath);

      return {
        path: filePath,
        success: false,
        originalSize,
        optimizedSize: originalSize,
        savedBytes: 0,
        backupPath,
        error: (e as Error).message
      };
    }
  }
}
