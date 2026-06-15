import { LocalAnalysisResult } from '../../shared/types';

export class LocalAssetAnalyzer {
  public async analyze(metadata: any): Promise<LocalAnalysisResult> {
    const requiredReduction = Math.max(0, metadata.totalAssetSize - metadata.targetSize);
    const recommendations: any[] = [];
    const warnings: any[] = [];

    metadata.files.forEach((file: any) => {
      const ext = file.extension.toLowerCase();
      let risk: 'low' | 'medium' | 'high' = 'low';
      let action = '';
      let estAfter = file.sizeBytes;
      let reason = '';
      let params: any = {};

      if (file.isSpineRelated) {
        risk = 'high';
        action = 'analyze_spine_only';
        estAfter = file.sizeBytes;
        reason = 'Spine texture detected. Spine assets are locked and excluded from optimization.';
        warnings.push({
          path: file.path,
          message: `Spine asset is locked for safety: ${file.name}`
        });
      } else if (ext === 'png') {
        action = 'compress_png';
        estAfter = Math.round(file.sizeBytes * 0.6);
        reason = 'Reduce PNG size with palette/deflate compression.';
        params = { quality: 85 };
      } else if (ext === 'jpg' || ext === 'jpeg') {
        action = 'compress_jpg';
        estAfter = Math.round(file.sizeBytes * 0.75);
        reason = 'Reduce JPEG quality safely while stripping metadata.';
        params = { quality: 80 };
      } else if (ext === 'webp') {
        action = 'compress_webp';
        estAfter = Math.round(file.sizeBytes * 0.75);
        reason = 'Adjust WebP quality for better size balance.';
        params = { quality: 80 };
      } else if (ext === 'wav') {
        risk = 'medium';
        action = 'convert_wav_to_ogg';
        estAfter = Math.round(file.sizeBytes * 0.15);
        reason = 'Uncompressed WAV has high saving potential. Convert to OGG at a balanced bitrate.';
        params = { targetFormat: 'ogg', bitrate: '128k' };
      } else if (ext === 'mp3') {
        action = 'compress_mp3';
        estAfter = Math.round(file.sizeBytes * 0.78);
        reason = 'Reduce bitrate for large MP3 assets.';
        params = { bitrate: '128k' };
      } else if (ext === 'ogg') {
        action = 'compress_ogg';
        estAfter = Math.round(file.sizeBytes * 0.8);
        reason = 'Adjust OGG bitrate slightly.';
        params = { bitrate: '96k' };
      }

      if (action) {
        recommendations.push({
          path: file.path,
          risk,
          priority: file.isSpineRelated ? 3 : (ext === 'wav' ? 1 : 2),
          action,
          reason,
          estimatedBeforeBytes: file.sizeBytes,
          estimatedAfterBytes: estAfter,
          estimatedReductionBytes: file.sizeBytes - estAfter,
          params
        });
      }
    });

    const totalEstimatedSavings = recommendations.reduce((acc, recommendation) => acc + recommendation.estimatedReductionBytes, 0);

    return {
      summary: {
        currentSizeBytes: metadata.totalAssetSize,
        targetSizeBytes: metadata.targetSize,
        requiredReductionBytes: requiredReduction,
        estimatedReductionBytes: totalEstimatedSavings,
        canReachTarget: totalEstimatedSavings >= requiredReduction
      },
      recommendations: recommendations.sort((a, b) => a.priority - b.priority),
      warnings
    };
  }
}
