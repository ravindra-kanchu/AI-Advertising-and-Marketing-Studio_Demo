export interface PromptImproveInput {
  originalPrompt: string;
  productName: string;
  productDescription: string;
  audience: string;
  style: string;
}

export interface PromptImproveResult {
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

export interface MarketingTextInput {
  productId: string;
  productName: string;
  productDescription: string;
  audience: string;
  style: string;
  prompt: string;
}

export interface MarketingTextResult {
  headline: string;
  slogan: string;
  caption: string;
  description: string;
  script: string;
  mode: 'demo' | 'ai';
  provider: string;
}

export interface TextProvider {
  readonly name: string;
  improvePrompt(input: PromptImproveInput): Promise<PromptImproveResult>;
  generateMarketingText(input: MarketingTextInput): Promise<MarketingTextResult>;
}

export interface ImageGenerateInput {
  productId: string;
  productName: string;
  headline?: string;
  prompt: string;
  style: string;
}

export interface ImageGenerateResult {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  mode: 'demo' | 'ai';
  provider: string;
  note: string;
}

export interface ImageProvider {
  readonly name: string;
  generatePoster(input: ImageGenerateInput): Promise<ImageGenerateResult>;
}

export interface VoiceOption {
  id: string;
  label: string;
  language: string;
  tone: string;
}

export interface TTSGenerateInput {
  script: string;
  voiceId: string;
  language: string;
  style: string;
}

export interface TTSGenerateResult {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  durationSeconds?: number;
  mode: 'demo' | 'ai';
  provider: string;
  note: string;
}

export interface TTSProvider {
  readonly name: string;
  getSupportedVoices(): VoiceOption[];
  generateSpeech(input: TTSGenerateInput): Promise<TTSGenerateResult>;
}
