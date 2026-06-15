import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import { AssetFile } from '../../shared/types';
import { IMAGE_EXTENSIONS, AUDIO_EXTENSIONS, SPINE_EXTENSIONS, EXCLUDE_DIRS, IMAGE_INPUT_LIMITS } from '../../shared/constants';
import { SpineAnalyzer } from './spineAnalyzer';
import { GitService } from './gitService';

export class AssetScanner {
  private repoRoot: string;

  constructor(repoRoot: string) {
    this.repoRoot = path.resolve(repoRoot);
  }

  /**
   * Recursively scans directory for assets
   */
  public async scan(): Promise<AssetFile[]> {
    const assetFiles: { path: string; name: string }[] = [];
    
    if (!fs.existsSync(this.repoRoot)) {
      return [];
    }

    // 1. Recursive Directory Scan
    this.scanDir(this.repoRoot, assetFiles);

    // 2. Link Spine Assets
    const pngToAtlasMap = SpineAnalyzer.linkSpineAssets(assetFiles);

    // 3. Initialize Git Statuses
    const gitService = new GitService(this.repoRoot);
    const gitStatuses = await gitService.getFileStatuses();

    // 4. Enrich metadata parallelly
    const enrichedFiles: AssetFile[] = [];

    for (const f of assetFiles) {
      const ext = path.extname(f.path).toLowerCase().replace('.', '');
      let type: 'image' | 'audio' | 'spine' = 'image';

      if (IMAGE_EXTENSIONS.includes(ext)) {
        type = 'image';
      } else if (AUDIO_EXTENSIONS.includes(ext)) {
        type = 'audio';
      } else if (SPINE_EXTENSIONS.includes(ext)) {
        type = 'spine';
      } else {
        continue; // Unhandled type
      }

      const stats = fs.statSync(f.path);
      const isSpinePng = pngToAtlasMap.has(f.path);
      const atlasRef = pngToAtlasMap.get(f.path);

      const fileData: AssetFile = {
        path: f.path,
        name: f.name,
        type,
        extension: ext,
        sizeBytes: stats.size,
        isSpineRelated: type === 'spine' || isSpinePng,
        referencedByAtlas: atlasRef ? path.basename(atlasRef) : undefined,
        gitStatus: gitStatuses.get(path.relative(this.repoRoot, f.path)) || 'clean',
        validationWarnings: []
      };

      // Extract details based on file type
      if (type === 'image') {
        try {
          // Attempt image resolution extraction via sharp
          const metadata = await sharp(f.path).metadata();
          fileData.width = metadata.width;
          fileData.height = metadata.height;
        } catch (e) {
          // Fallback if sharp fails/is busy
          fileData.width = 1024;
          fileData.height = 1024;
        }

        if (stats.size > IMAGE_INPUT_LIMITS.maxBytes) {
          fileData.validationWarnings?.push('PRISM image input limit warning: image is larger than 10MB.');
        }

        if (
          fileData.width &&
          fileData.height &&
          (fileData.width < IMAGE_INPUT_LIMITS.minWidth ||
            fileData.height < IMAGE_INPUT_LIMITS.minHeight ||
            fileData.width > IMAGE_INPUT_LIMITS.maxWidth ||
            fileData.height > IMAGE_INPUT_LIMITS.maxHeight)
        ) {
          fileData.validationWarnings?.push('Recommended image resolution is 512x512 to 4096x4096.');
        }
      } else if (type === 'audio') {
        // Simple heuristic estimate for duration/bitrate without heavy binary dependency
        // Standard WAV is around 1411kbps. Standard MP3 is usually 128-320kbps.
        let defaultBitrate = 128; // kbps
        if (ext === 'wav') {
          defaultBitrate = 1411;
        } else if (ext === 'ogg') {
          defaultBitrate = 96;
        }

        fileData.bitrate = defaultBitrate;
        // duration = size_in_bits / bitrate_in_bits
        const sizeInBits = stats.size * 8;
        const durationSec = sizeInBits / (defaultBitrate * 1000);
        fileData.duration = Math.round(durationSec * 10) / 10;
      }

      enrichedFiles.push(fileData);
    }

    return enrichedFiles;
  }

  private scanDir(currentDir: string, accumulated: { path: string; name: string }[]) {
    try {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);

        if (entry.isDirectory()) {
          if (EXCLUDE_DIRS.includes(entry.name)) {
            continue;
          }
          this.scanDir(fullPath, accumulated);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase().replace('.', '');
          const isSupported =
            IMAGE_EXTENSIONS.includes(ext) ||
            AUDIO_EXTENSIONS.includes(ext) ||
            SPINE_EXTENSIONS.includes(ext);

          if (isSupported) {
            accumulated.push({ path: fullPath, name: entry.name });
          }
        }
      }
    } catch (e) {
      console.error(`Failed to read directory ${currentDir}:`, e);
    }
  }
}
