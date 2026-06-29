export type VideoCodec = 'h264' | 'h265';
export type VideoResolution = '1920x1080' | '1280x720' | '854x480';
export type TransitionType = 'cut' | 'fade' | 'dissolve';
export type OverlayPosition = 'top' | 'bottom' | 'center';
export type OverlayStyle = 'title' | 'subtitle' | 'caption';
export type AudioTrackType = 'music' | 'tts' | 'sfx';

export interface TtsConfig {
  text: string;
  voice_id: string;
  model?: string;
  output_file?: string;
  delay_ms?: number;
}

export interface SfxConfig {
  prompt: string;
  duration_ms?: number;
  output_file?: string;
}

export interface OverlayConfig {
  text: string;
  position: OverlayPosition;
  style?: OverlayStyle;
}

export interface VideoScene {
  id: string;
  label: string;
  clip: string;
  duration_ms: number;
  tts?: TtsConfig | null;
  sfx?: SfxConfig | null;
  overlay?: OverlayConfig | null;
  transition?: TransitionType;
}

export interface AudioTrack {
  id: string;
  type: AudioTrackType;
  source: string;
  volume?: number;
  offset_ms?: number;
  fade_in_ms?: number;
  fade_out_ms?: number;
}

export interface VideoOutput {
  path: string;
  resolution: VideoResolution;
  fps: number;
  codec: VideoCodec;
}

export interface VideoComposition {
  title: string;
  version: string;
  project_dir?: string;
  output: VideoOutput;
  scenes: VideoScene[];
  global_audio?: AudioTrack[];
}

// Status of each generated asset per scene
export type AssetStatus = 'pending' | 'generating' | 'ready' | 'error';

export interface SceneAssetStatus {
  sceneId: string;
  clip: AssetStatus;
  tts: AssetStatus;
  sfx: AssetStatus;
  ttsUrl?: string;
  sfxUrl?: string;
  error?: string;
}
