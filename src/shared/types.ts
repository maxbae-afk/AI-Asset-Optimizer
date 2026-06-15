export interface AssetFile {
  path: string;
  name: string;
  type: 'image' | 'audio' | 'spine';
  extension: string;
  sizeBytes: number;
  width?: number; // For images
  height?: number; // For images
  duration?: number; // For audio (seconds)
  bitrate?: number; // For audio (kbps)
  isSpineRelated: boolean;
  referencedByAtlas?: string; // name of atlas referencing it
  gitStatus?: 'added' | 'modified' | 'untracked' | 'clean';
  validationWarnings?: string[];
}

export interface OptimizationParams {
  quality?: number;
  resizeRatio?: number;
  targetFormat?: string;
  bitrate?: string;
  allowImageResize?: boolean;
  allowQualityCompression?: boolean;
}

export interface CompressionSettings {
  jpgQuality: number;
  pngQuality: number;
  webpQuality: number;
  audioBitrate: '96k' | '128k' | '160k';
  allowImageResize: boolean;
  allowQualityCompression: boolean;
}

export interface OptimizationRecommendation {
  path: string;
  risk: 'low' | 'medium' | 'high';
  priority: number;
  action: string;
  reason: string;
  estimatedBeforeBytes: number;
  estimatedAfterBytes: number;
  estimatedReductionBytes: number;
  params: OptimizationParams;
}

export interface OptimizationWarning {
  path: string;
  message: string;
}

export interface LocalAnalysisResult {
  summary: {
    currentSizeBytes: number;
    targetSizeBytes: number;
    requiredReductionBytes: number;
    estimatedReductionBytes: number;
    canReachTarget: boolean;
  };
  recommendations: OptimizationRecommendation[];
  warnings: OptimizationWarning[];
}

export interface OptimizationResult {
  path: string;
  success: boolean;
  originalSize: number;
  optimizedSize: number;
  savedBytes: number;
  backupPath?: string;
  error?: string;
}

export interface OptimizerReport {
  timestamp: string;
  repoRoot: string;
  totalBeforeBytes: number;
  totalAfterBytes: number;
  totalSavedBytes: number;
  results: OptimizationResult[];
}
