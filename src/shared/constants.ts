export const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'];
export const AUDIO_EXTENSIONS = ['mp3', 'wav', 'ogg'];
export const SPINE_EXTENSIONS = ['json', 'atlas'];

export const IMAGE_INPUT_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  minWidth: 512,
  minHeight: 512,
  maxWidth: 4096,
  maxHeight: 4096
} as const;

export const EXCLUDE_DIRS = [
  '.git',
  'node_modules',
  'dist',
  'build',
  '.cache',
  'build cache',
  'bin',
  'obj',
  'temp',
  'tmp',
  '.asset-optimizer-backup'
];

export const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
} as const;
