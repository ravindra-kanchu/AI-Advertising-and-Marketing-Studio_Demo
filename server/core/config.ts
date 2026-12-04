import path from 'node:path';
import { hasGeminiApiKey } from './geminiClient.ts';

export type ProviderMode = 'demo' | 'gemini';

export interface AppConfig {
  appEnv: string;
  demoMode: boolean;
  port: number;
  frontendOrigin: string;
  textProvider: ProviderMode;
  textModel: string;
  imageProvider: ProviderMode;
  imageModel: string;
  ttsProvider: ProviderMode;
  ttsModel: string;
  storageDir: string;
  ffmpegPath: string;
  maxAssetBytes: number;
}

function parseProvider(value: string | undefined, demoMode: boolean): ProviderMode {
  if (demoMode) {
    return 'demo';
  }
  const normalized = (value ?? 'gemini').trim().toLowerCase();
  return normalized === 'demo' ? 'demo' : 'gemini';
}

export function loadConfig(): AppConfig {
  const demoModeEnv = process.env.DEMO_MODE?.trim().toLowerCase();
  const keyAvailable = hasGeminiApiKey();

  // If user only pastes GEMINI_API_KEY in .env without setting DEMO_MODE, automatically use Gemini.
  // If DEMO_MODE="true" is explicitly set, honor it; if no key is present, fall back to Demo Mode.
  let demoMode: boolean;
  if (demoModeEnv === 'true') {
    demoMode = true;
  } else if (demoModeEnv === 'false') {
    demoMode = false;
  } else {
    demoMode = !keyAvailable;
  }

  const port = Number.parseInt(process.env.PORT ?? '3000', 10) || 3000;
  const storageDirEnv = process.env.STORAGE_DIR?.trim() || 'genrated_temp';

  return {
    appEnv: process.env.APP_ENV?.trim() || process.env.NODE_ENV?.trim() || 'development',
    demoMode,
    port,
    frontendOrigin: process.env.FRONTEND_ORIGIN?.trim() || `http://localhost:${port}`,
    textProvider: parseProvider(process.env.TEXT_PROVIDER, demoMode),
    textModel: process.env.TEXT_MODEL?.trim() || 'gemini-4-hydrogen',
    imageProvider: parseProvider(process.env.IMAGE_PROVIDER, demoMode),
    imageModel: process.env.IMAGE_MODEL?.trim() || 'gemini-3.1-flash-lite-image',
    ttsProvider: parseProvider(process.env.TTS_PROVIDER, demoMode),
    ttsModel: process.env.TTS_MODEL?.trim() || 'gemini-3.8-flash-lite-tts',
    storageDir: path.resolve(process.cwd(), storageDirEnv),
    ffmpegPath: process.env.FFMPEG_PATH?.trim() || 'ffmpeg',
    maxAssetBytes: 25 * 1024 * 1024, // 25 MB max generated asset
  };
}
