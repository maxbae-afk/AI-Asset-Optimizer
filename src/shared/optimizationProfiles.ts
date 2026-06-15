import { AssetFile, CompressionSettings, OptimizationParams, OptimizationRecommendation } from './types';

export const DEFAULT_COMPRESSION_SETTINGS: CompressionSettings = {
  jpgQuality: 80,
  pngQuality: 85,
  webpQuality: 80,
  audioBitrate: '128k',
  allowImageResize: false,
  allowQualityCompression: true
};

export interface RecommendedCompressionSettings {
  jpgQuality?: number;
  pngQuality?: number;
  webpQuality?: number;
  audioBitrate?: CompressionSettings['audioBitrate'];
}

const bitrateOrder: CompressionSettings['audioBitrate'][] = ['96k', '128k', '160k'];

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getQualityForExtension(extension: string, settings: CompressionSettings): number | undefined {
  if (extension === 'jpg' || extension === 'jpeg') return settings.jpgQuality;
  if (extension === 'png') return settings.pngQuality;
  if (extension === 'webp') return settings.webpQuality;
  return undefined;
}

function estimateImageAfterSize(file: AssetFile, recommendation: OptimizationRecommendation | undefined, settings: CompressionSettings): number {
  if (file.isSpineRelated) {
    return file.sizeBytes;
  }

  const quality = getQualityForExtension(file.extension, settings);
  if (!quality) {
    return recommendation?.estimatedAfterBytes ?? file.sizeBytes;
  }

  if (recommendation?.estimatedAfterBytes) {
    const recommendedQuality = recommendation.params?.quality ?? quality;
    const qualityDelta = quality - recommendedQuality;
    const qualityScale = clampNumber(1 + qualityDelta * 0.012, 0.72, 1.22);
    return Math.min(file.sizeBytes, Math.round(recommendation.estimatedAfterBytes * qualityScale));
  }

  if (file.extension === 'png') {
    const ratio = clampNumber(0.35 + quality / 170, 0.52, 0.9);
    return Math.round(file.sizeBytes * ratio);
  }

  if (file.extension === 'webp') {
    const ratio = clampNumber(0.42 + quality / 190, 0.55, 0.88);
    return Math.round(file.sizeBytes * ratio);
  }

  const ratio = clampNumber(0.36 + quality / 185, 0.55, 0.9);
  return Math.round(file.sizeBytes * ratio);
}

function bitrateToRatio(file: AssetFile, bitrate: CompressionSettings['audioBitrate']): number {
  if (file.extension === 'wav') {
    if (bitrate === '96k') return 0.1;
    if (bitrate === '160k') return 0.19;
    return 0.15;
  }

  if (file.extension === 'mp3' || file.extension === 'ogg') {
    if (bitrate === '96k') return 0.65;
    if (bitrate === '160k') return 0.9;
    return 0.78;
  }

  return 1;
}

function estimateAudioAfterSize(file: AssetFile, recommendation: OptimizationRecommendation | undefined, settings: CompressionSettings): number {
  if (!['wav', 'mp3', 'ogg'].includes(file.extension)) {
    return recommendation?.estimatedAfterBytes ?? file.sizeBytes;
  }

  if (recommendation?.estimatedAfterBytes && recommendation.params?.bitrate) {
    const recommendedIndex = Math.max(0, bitrateOrder.indexOf(recommendation.params.bitrate as CompressionSettings['audioBitrate']));
    const selectedIndex = Math.max(0, bitrateOrder.indexOf(settings.audioBitrate));
    const scale = clampNumber(1 + (selectedIndex - recommendedIndex) * 0.18, 0.72, 1.24);
    return Math.min(file.sizeBytes, Math.round(recommendation.estimatedAfterBytes * scale));
  }

  return Math.round(file.sizeBytes * bitrateToRatio(file, settings.audioBitrate));
}

export function estimateOptimizedSize(
  file: AssetFile,
  recommendation: OptimizationRecommendation | undefined,
  settings: CompressionSettings
): number {
  if (file.type === 'spine' || file.isSpineRelated) {
    return file.sizeBytes;
  }

  if (file.type === 'audio') {
    return estimateAudioAfterSize(file, recommendation, settings);
  }

  return estimateImageAfterSize(file, recommendation, settings);
}

export function applyTargetPressureToParams(
  file: AssetFile,
  params: OptimizationParams,
  targetRatio: number
): OptimizationParams {
  const adjusted: OptimizationParams = { ...params };
  const clampedTargetRatio = clampNumber(targetRatio || 1, 0.3, 1);

  if (file.type === 'image') {
    const imageResizeRatio = settingsAllowsImageResize(params) && clampedTargetRatio < 0.85
      ? Math.max(0.55, Math.sqrt(clampedTargetRatio))
      : 1;
    const qualityPenalty = settingsAllowsQualityCompression(params) && clampedTargetRatio < 0.85
      ? Math.round((0.85 - clampedTargetRatio) * 45)
      : 0;

    if (typeof adjusted.quality === 'number') {
      adjusted.quality = Math.max(55, adjusted.quality - qualityPenalty);
    }

    if (imageResizeRatio < 1) {
      adjusted.resizeRatio = Math.min(adjusted.resizeRatio ?? 1, imageResizeRatio);
    }
  }

  if (file.type === 'audio' && clampedTargetRatio < 0.75) {
    adjusted.bitrate = '96k';
  }

  return adjusted;
}

function settingsAllowsImageResize(params: OptimizationParams): boolean {
  return (params as OptimizationParams & { allowImageResize?: boolean }).allowImageResize !== false;
}

function settingsAllowsQualityCompression(params: OptimizationParams): boolean {
  return (params as OptimizationParams & { allowQualityCompression?: boolean }).allowQualityCompression !== false;
}

export function estimateOptimizedSizeFromParams(file: AssetFile, params: OptimizationParams): number {
  if (file.type === 'spine' || file.isSpineRelated) {
    return file.sizeBytes;
  }

  if (file.type === 'audio') {
    const bitrate = (params.bitrate || '128k') as CompressionSettings['audioBitrate'];
    return Math.round(file.sizeBytes * bitrateToRatio(file, bitrate));
  }

  const allowQualityCompression = params.allowQualityCompression !== false;
  const quality = allowQualityCompression ? (params.quality ?? 80) : 100;
  const resizeRatio = params.resizeRatio ?? 1;
  let formatRatio = 0.78;

  if (!allowQualityCompression) {
    formatRatio = 1;
  } else if (file.extension === 'png') {
    formatRatio = clampNumber(0.35 + quality / 170, 0.52, 0.9);
  } else if (file.extension === 'webp') {
    formatRatio = clampNumber(0.42 + quality / 190, 0.55, 0.88);
  } else if (file.extension === 'jpg' || file.extension === 'jpeg') {
    formatRatio = clampNumber(0.36 + quality / 185, 0.55, 0.9);
  }

  const resizeAreaRatio = clampNumber(resizeRatio, 0.1, 1) ** 2;
  return Math.min(file.sizeBytes, Math.round(file.sizeBytes * formatRatio * resizeAreaRatio));
}

export function buildTargetAwareOptimizationParams(
  file: AssetFile,
  recommendation: OptimizationRecommendation | undefined,
  settings: CompressionSettings,
  targetRatio: number
): OptimizationParams {
  return applyTargetPressureToParams(
    file,
    buildOptimizationParams(file, recommendation, settings),
    targetRatio
  );
}

export function buildOptimizationParams(
  file: AssetFile,
  recommendation: OptimizationRecommendation | undefined,
  settings: CompressionSettings
): OptimizationParams {
  const params: OptimizationParams = {
    ...(recommendation?.params ?? {}),
    allowImageResize: settings.allowImageResize,
    allowQualityCompression: settings.allowQualityCompression
  };

  const quality = getQualityForExtension(file.extension, settings);
  if (quality && settings.allowQualityCompression) {
    params.quality = quality;
  }

  if (file.type === 'audio') {
    params.bitrate = settings.audioBitrate;
    if (file.extension === 'wav') {
      params.targetFormat = recommendation?.params?.targetFormat ?? 'ogg';
    }
  }

  if (file.type === 'image') {
    params.targetFormat = file.extension === 'jpeg' ? 'jpeg' : file.extension;
  }

  return params;
}

export function deriveRecommendedSettings(recommendations: OptimizationRecommendation[]): RecommendedCompressionSettings {
  const qualityBuckets: Record<'jpgQuality' | 'pngQuality' | 'webpQuality', number[]> = {
    jpgQuality: [],
    pngQuality: [],
    webpQuality: []
  };
  const bitrateCounts = new Map<CompressionSettings['audioBitrate'], number>();

  for (const rec of recommendations) {
    const extension = rec.path.split('.').pop()?.toLowerCase();
    const quality = rec.params?.quality;

    if (typeof quality === 'number') {
      if (extension === 'jpg' || extension === 'jpeg') qualityBuckets.jpgQuality.push(quality);
      if (extension === 'png') qualityBuckets.pngQuality.push(quality);
      if (extension === 'webp') qualityBuckets.webpQuality.push(quality);
    }

    const bitrate = rec.params?.bitrate as CompressionSettings['audioBitrate'] | undefined;
    if (bitrate && bitrateOrder.includes(bitrate)) {
      bitrateCounts.set(bitrate, (bitrateCounts.get(bitrate) ?? 0) + 1);
    }
  }

  const average = (values: number[]) => values.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : undefined;

  let audioBitrate: CompressionSettings['audioBitrate'] | undefined;
  let maxCount = 0;
  for (const [bitrate, count] of bitrateCounts) {
    if (count > maxCount) {
      maxCount = count;
      audioBitrate = bitrate;
    }
  }

  return {
    jpgQuality: average(qualityBuckets.jpgQuality),
    pngQuality: average(qualityBuckets.pngQuality),
    webpQuality: average(qualityBuckets.webpQuality),
    audioBitrate
  };
}
