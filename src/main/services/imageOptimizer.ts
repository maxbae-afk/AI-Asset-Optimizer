import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import { OptimizationParams, OptimizationResult } from '../../shared/types';
import { BackupService } from './backupService';

export class ImageOptimizer {
  private repoRoot: string;
  private backupService: BackupService;

  constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
    this.backupService = new BackupService(this.repoRoot);
  }

  /**
   * Optimizes a single image file based on provided parameters
   */
  public async optimize(filePath: string, params: OptimizationParams): Promise<OptimizationResult> {
    const originalSize = fs.statSync(filePath).size;
    let backupPath: string | undefined;
    let tempPath: string | undefined;

    try {
      // 1. Double check file exists
      if (!fs.existsSync(filePath)) {
        throw new Error(`File does not exist: ${filePath}`);
      }

      // 2. BACK UP THE ORIGINAL FILE (MANDATORY REQUIREMENT)
      backupPath = this.backupService.backupFile(this.repoRoot, filePath);

      const ext = path.extname(filePath).toLowerCase();
      let pipeline = sharp(backupPath); // always read from backup to optimize in-place safely

      // A. Optional Resizing
      if (params.resizeRatio && params.resizeRatio < 1 && params.resizeRatio > 0) {
        const metadata = await pipeline.metadata();
        if (metadata.width && metadata.height) {
          const targetWidth = Math.round(metadata.width * params.resizeRatio);
          pipeline = pipeline.resize({
            width: targetWidth,
            withoutEnlargement: true
          });
        }
      }

      // B. Quality & Compression config based on formats
      const allowQualityCompression = params.allowQualityCompression !== false;
      const quality = allowQualityCompression ? (params.quality || 80) : 100;
      let targetFormat = params.targetFormat ? params.targetFormat.toLowerCase() : undefined;
      
      // Keep the original extension in the MVP. Converting image formats can
      // break project references unless import paths are updated together.
      let destPath = filePath;
      const originalFormat = ext.replace('.', '');
      if (!targetFormat || targetFormat !== originalFormat) {
        targetFormat = originalFormat;
      }

      // Format-specific codecs
      if (targetFormat === 'png') {
        // Safe PNG compression using pngquant/deflate
        pipeline = pipeline.png({
          quality,
          compressionLevel: 9,
          palette: allowQualityCompression,
          effort: 10,
          adaptiveFiltering: true
        });
      } else if (targetFormat === 'jpg' || targetFormat === 'jpeg') {
        pipeline = pipeline.jpeg({
          quality,
          progressive: true,
          mozjpeg: true
        });
      } else if (targetFormat === 'webp') {
        pipeline = allowQualityCompression
          ? pipeline.webp({
            quality,
            effort: 6
          })
          : pipeline.webp({
            lossless: true,
            effort: 6
          });
      }

      // C. Run pipeline to a temp file first, then replace only if it is smaller.
      tempPath = `${destPath}.asset-optimizer-tmp`;
      await pipeline.toFile(tempPath);

      const tempSize = fs.statSync(tempPath).size;
      if (tempSize >= originalSize) {
        fs.unlinkSync(tempPath);

        return {
          path: destPath,
          success: true,
          originalSize,
          optimizedSize: originalSize,
          savedBytes: 0,
          backupPath,
          error: 'Skipped replacement because optimized image was not smaller than original.'
        };
      }

      fs.copyFileSync(tempPath, destPath);
      fs.unlinkSync(tempPath);
      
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
      console.error(`Failed to optimize image ${filePath}:`, e);

      if (tempPath && fs.existsSync(tempPath)) {
        try {
          fs.unlinkSync(tempPath);
        } catch (unlinkErr) {
          console.error(`Failed to remove temp image ${tempPath}:`, unlinkErr);
        }
      }

      // Rollback: copy backup back if write failed midway
      if (backupPath && fs.existsSync(backupPath) && !fs.existsSync(filePath)) {
        try {
          fs.copyFileSync(backupPath, filePath);
        } catch (copyErr) {
          console.error(`Failed to restore backup after failure for ${filePath}:`, copyErr);
        }
      }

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
