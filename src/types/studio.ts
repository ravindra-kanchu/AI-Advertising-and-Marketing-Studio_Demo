export type AdvertisingStyle = 'fun' | 'colourful' | 'modern' | 'sporty' | 'friendly';

export interface SampleProduct {
  id: string;
  name: string;
  tagline: string;
  defaultDescription: string;
  suggestedPrompt: string;
  imageUrl: string;
  accentHex: string;
  backdropHex: string;
}

export interface HealthStatus {
  status: 'ok' | 'error';
  demoMode: boolean;
  geminiConfigured: boolean;
  ffmpegAvailable: boolean;
  providers: {
    text: string;
    image: string;
    tts: string;
    video: string;
  };
  timestamp: string;
}

export interface PromptImproveResponse {
  improvedPrompt: string;
  explanation: string;
  suggestions: {
    subject: string;
    style: string;
    audience: string;
    background: string;
    mood: string;
  };
  mode: 'demo' | 'ai';
  provider: string;
}

export interface MarketingTextResponse {
  headline: string;
  slogan: string;
  caption: string;
  description: string;
  script: string;
  mode: 'demo' | 'ai';
  provider: string;
}

export interface ImageGenerateResponse {
  assetId: string;
  imageUrl: string;
  downloadUrl: string;
  mimeType: string;
  mode: 'demo' | 'ai';
  provider: string;
  note: string;
}

export interface VoiceOption {
  id: string;
  label: string;
  language: string;
  tone: string;
}

export interface VoicesResponse {
  mode: 'demo' | 'ai';
  provider: string;
  voices: VoiceOption[];
}

export interface AudioGenerateResponse {
  assetId: string;
  audioUrl: string;
  downloadUrl: string;
  durationSeconds?: number;
  mimeType: string;
  mode: 'demo' | 'ai';
  provider: string;
  note: string;
}

export interface VideoCreateResponse {
  assetId: string;
  videoUrl: string;
  downloadUrl: string;
  status: 'ready';
  durationSeconds: number;
  usedAudio: boolean;
  provider: string;
  note: string;
}

export interface SavedCampaign {
  id: string;
  productId: string;
  productName: string;
  productDescription: string;
  audience: string;
  style: AdvertisingStyle;
  originalPrompt: string;
  improvedPrompt: string;
  headline: string;
  slogan: string;
  caption: string;
  description: string;
  script: string;
  posterAssetId?: string;
  audioAssetId?: string;
  videoAssetId?: string;
  createdAt: string;
}

export const AUDIENCE_OPTIONS = [
  'Primary School Students (Ages 7-10)',
  'Middle School Students (Ages 11-14)',
  'Parents & Families',
  'Teachers & Classrooms',
  'Young Athletes & Explorers',
] as const;

export const STYLE_OPTIONS: Array<{ id: AdvertisingStyle; label: string; hint: string }> = [
  { id: 'fun', label: 'Fun', hint: 'Playful and bouncy' },
  { id: 'colourful', label: 'Colourful', hint: 'Bright and eye-catching' },
  { id: 'modern', label: 'Modern', hint: 'Crisp studio framing' },
  { id: 'sporty', label: 'Sporty', hint: 'Active and energetic' },
  { id: 'friendly', label: 'Friendly', hint: 'Warm and welcoming' },
];
