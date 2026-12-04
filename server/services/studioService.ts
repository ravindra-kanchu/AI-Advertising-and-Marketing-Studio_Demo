import type { AppConfig } from '../core/config.ts';
import { hasGeminiApiKey } from '../core/geminiClient.ts';
import { logger } from '../core/logger.ts';
import type {
  ImageGenerateInput,
  ImageGenerateResult,
  ImageProvider,
  MarketingTextInput,
  MarketingTextResult,
  PromptImproveInput,
  PromptImproveResult,
  TextProvider,
  TTSGenerateInput,
  TTSGenerateResult,
  TTSProvider,
  VoiceOption,
} from '../providers/base.ts';
import { DemoImageProvider, GeminiImageProvider } from '../providers/imageProvider.ts';
import { DemoTextProvider, GeminiTextProvider } from '../providers/textProvider.ts';
import { DemoTTSProvider, GeminiTTSProvider } from '../providers/ttsProvider.ts';
import type { MediaStorage } from '../storage/base.ts';
import { checkFfmpegAvailable, VideoService } from './videoService.ts';

function isTokenOrQuotaFailure(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('billing') ||
    msg.includes('permission_denied') ||
    msg.includes('token') ||
    msg.includes('not_found')
  );
}

export class StudioService {
  readonly config: AppConfig;
  readonly storage: MediaStorage;
  readonly videoService: VideoService;

  private readonly demoText: TextProvider;
  private readonly geminiText: TextProvider;
  private readonly demoImage: ImageProvider;
  private readonly geminiImage: ImageProvider;
  private readonly demoTts: TTSProvider;
  private readonly geminiTts: TTSProvider;

  constructor(
    config: AppConfig,
    storage: MediaStorage,
    overrides?: {
      geminiText?: TextProvider;
      geminiImage?: ImageProvider;
      geminiTts?: TTSProvider;
    },
  ) {
    this.config = config;
    this.storage = storage;
    this.videoService = new VideoService(config.ffmpegPath, storage);

    this.demoText = new DemoTextProvider();
    this.geminiText = overrides?.geminiText ?? new GeminiTextProvider(config.textModel);
    this.demoImage = new DemoImageProvider(config.ffmpegPath);
    this.geminiImage = overrides?.geminiImage ?? new GeminiImageProvider(config.imageModel);
    this.demoTts = new DemoTTSProvider(config.ffmpegPath);
    this.geminiTts = overrides?.geminiTts ?? new GeminiTTSProvider(config.ttsModel);
  }

  getTextProvider(preferDemo?: boolean): TextProvider {
    if (preferDemo === true) return this.demoText;
    if (preferDemo === false && hasGeminiApiKey()) return this.geminiText;
    if (this.config.demoMode || this.config.textProvider === 'demo') {
      return this.demoText;
    }
    return this.geminiText;
  }

  getImageProvider(preferDemo?: boolean): ImageProvider {
    if (preferDemo === true) return this.demoImage;
    if (preferDemo === false && hasGeminiApiKey()) {
      return this.geminiImage;
    }
    if (this.config.demoMode || this.config.imageProvider === 'demo') {
      return this.demoImage;
    }
    return this.geminiImage;
  }

  getTTSProvider(preferDemo?: boolean): TTSProvider {
    if (preferDemo === true) return this.demoTts;
    if (preferDemo === false && hasGeminiApiKey()) return this.geminiTts;
    if (this.config.demoMode || this.config.ttsProvider === 'demo') {
      return this.demoTts;
    }
    return this.geminiTts;
  }

  async improvePrompt(input: PromptImproveInput, preferDemo?: boolean): Promise<PromptImproveResult> {
    const provider = this.getTextProvider(preferDemo);
    if (provider === this.demoText) {
      return provider.improvePrompt(input);
    }
    try {
      return await provider.improvePrompt(input);
    } catch (error) {
      if (isTokenOrQuotaFailure(error)) {
        logger.warn('prompts', 'Gemini tokens/quota unavailable; falling back to open-source local prompt coach');
        const fallback = await this.demoText.improvePrompt(input);
        return {
          ...fallback,
          provider: 'opensource-fallback-text',
          explanation: `${fallback.explanation} (Auto-switched to open-source local mode because Gemini tokens/quota were unavailable.)`,
        };
      }
      throw error;
    }
  }

  async generateMarketingText(input: MarketingTextInput, preferDemo?: boolean): Promise<MarketingTextResult> {
    const provider = this.getTextProvider(preferDemo);
    if (provider === this.demoText) {
      return provider.generateMarketingText(input);
    }
    try {
      return await provider.generateMarketingText(input);
    } catch (error) {
      if (isTokenOrQuotaFailure(error)) {
        logger.warn('text', 'Gemini tokens/quota unavailable; falling back to open-source local story creator');
        const fallback = await this.demoText.generateMarketingText(input);
        return {
          ...fallback,
          provider: 'opensource-fallback-text',
        };
      }
      throw error;
    }
  }

  async generatePoster(input: ImageGenerateInput, preferDemo?: boolean): Promise<ImageGenerateResult> {
    const provider = this.getImageProvider(preferDemo);
    if (provider === this.demoImage) {
      return provider.generatePoster(input);
    }
    try {
      return await provider.generatePoster(input);
    } catch (error) {
      if (isTokenOrQuotaFailure(error)) {
        logger.warn('images', 'Gemini image tokens/quota unavailable; falling back to open-source FFmpeg poster');
        const fallback = await this.demoImage.generatePoster(input);
        return {
          ...fallback,
          provider: 'opensource-ffmpeg-poster',
          note: 'Gemini image generation is not enabled on Free Tier keys — automatically composed your poster locally with open-source FFmpeg.',
        };
      }
      throw error;
    }
  }

  async generateSpeech(input: TTSGenerateInput, preferDemo?: boolean): Promise<TTSGenerateResult> {
    const provider = this.getTTSProvider(preferDemo);
    if (provider === this.demoTts) {
      return provider.generateSpeech(input);
    }
    try {
      return await provider.generateSpeech(input);
    } catch (error) {
      if (isTokenOrQuotaFailure(error)) {
        logger.warn('audio', 'Gemini TTS tokens/quota unavailable; falling back to open-source FFmpeg flite');
        const fallback = await this.demoTts.generateSpeech(input);
        return {
          ...fallback,
          provider: 'opensource-ffmpeg-flite',
          note: 'Gemini TTS quota unavailable — automatically synthesized voice locally with open-source FFmpeg flite.',
        };
      }
      throw error;
    }
  }

  getSupportedVoices(preferDemo?: boolean): {
    mode: 'demo' | 'ai';
    provider: string;
    voices: VoiceOption[];
  } {
    const provider = this.getTTSProvider(preferDemo);
    const isDemo = provider === this.demoTts;
    return {
      mode: isDemo ? 'demo' : 'ai',
      provider: provider.name,
      voices: provider.getSupportedVoices(),
    };
  }

  async getHealthStatus() {
    const ffmpegAvailable = await checkFfmpegAvailable(this.config.ffmpegPath);
    return {
      status: 'ok' as const,
      demoMode: this.config.demoMode,
      geminiConfigured: hasGeminiApiKey(),
      ffmpegAvailable,
      providers: {
        text: this.config.demoMode ? 'demo' : this.config.textProvider,
        image: this.config.demoMode ? 'demo' : this.config.imageProvider,
        tts: this.config.demoMode ? 'demo' : this.config.ttsProvider,
        video: ffmpegAvailable ? 'ffmpeg' : 'unavailable',
      },
      timestamp: new Date().toISOString(),
    };
  }
}
