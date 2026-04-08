export type AudioType = 'music' | 'sfx';

export interface TrackLayer {
  id: string;
  type: AudioType;
  label: string;
  volume: number;
  muted: boolean;
  color: string;
}

export interface GeneratedVersion {
  id: string;
  name: string;
  duration: number;
  createdAt: string;
  tracks: TrackLayer[];
  thumbnailSeed: number;
  isRegenerating?: boolean;
}

export interface GenerationConfig {
  audioTypes: AudioType[];
  prompt: string;
  volume: number;
  outputDuration: number;
  videoFiles: File[];
  videoDuration: number;
}

export interface GenerationGroup {
  id: string;
  prompt: string;
  createdAt: string;
  versions: GeneratedVersion[];
  config: GenerationConfig;
}

export function labelForType(type: AudioType): string {
  switch (type) {
    case 'music': return 'Music';
    case 'sfx': return 'Sound Effects';
  }
}

export function colorForType(type: AudioType): string {
  switch (type) {
    case 'music': return '#007AFF';
    case 'sfx': return '#FF9500';
  }
}
