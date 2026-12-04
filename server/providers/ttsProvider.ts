import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { getGeminiTtsClient, hasGeminiApiKey } from '../core/geminiClient.ts';
import { resolveFfmpegExecutable } from '../services/videoService.ts';
import { sanitizeSingleLineText } from '../utils/safety.ts';
import type { TTSGenerateInput, TTSGenerateResult, TTSProvider, VoiceOption } from './base.ts';

const execFileAsync = promisify(execFile);

const DEMO_VOICES: VoiceOption[] = [
  { id: 'slt', label: 'Sunny Storyteller (Demo)', language: 'en-US', tone: 'Warm & Friendly' },
  { id: 'rms', label: 'Coach Alex (Demo)', language: 'en-US', tone: 'Energetic & Clear' },
  { id: 'awb', label: 'Studio Host (Demo)', language: 'en-GB', tone: 'Crisp & Calm' },
];

const GEMINI_VOICES: VoiceOption[] = [
  { id: 'Kore', label: 'Kore (Bright & Clear)', language: 'en-US', tone: 'Cheerful Narrator' },
  { id: 'Puck', label: 'Puck (Upbeat & Playful)', language: 'en-US', tone: 'Energetic Kid-Friendly' },
  { id: 'Zephyr', label: 'Zephyr (Warm & Gentle)', language: 'en-US', tone: 'Calm Storyteller' },
  { id: 'Charon', label: 'Charon (Steady & Bold)', language: 'en-US', tone: 'Confident Announcer' },
];

function estimateWavDurationSeconds(buffer: Buffer): number {
  // Standard 16-bit mono WAV header has sample rate at byte 24 and byte rate at byte 28
  if (buffer.length > 44 && buffer.toString('ascii', 0, 4) === 'RIFF') {
    const byteRate = buffer.readUInt32LE(28);
    if (byteRate > 0) {
      return Number(((buffer.length - 44) / byteRate).toFixed(1));
    }
  }
  return 0;
}

export class DemoTTSProvider implements TTSProvider {
  readonly name = 'demo-flite-tts';
  private readonly ffmpegPath: string;

  constructor(ffmpegPath = 'ffmpeg') {
    this.ffmpegPath = ffmpegPath;
  }

  getSupportedVoices(): VoiceOption[] {
    return DEMO_VOICES;
  }

  async generateSpeech(input: TTSGenerateInput): Promise<TTSGenerateResult> {
    const validVoice = DEMO_VOICES.find((v) => v.id === input.voiceId) ?? DEMO_VOICES[0];
    const cleanScript = sanitizeSingleLineText(input.script, 450).replace(/[':]/g, ' ');
    const tmpWav = path.join(os.tmpdir(), `tts-demo-${Date.now()}-${Math.random().toString(16).slice(2)}.wav`);

    try {
      const ffmpegBin = await resolveFfmpegExecutable(this.ffmpegPath, true);
      if (!ffmpegBin) {
        throw new Error('FFmpeg executable not found');
      }

      await execFileAsync(
        ffmpegBin,
        [
          '-y',
          '-f',
          'lavfi',
          '-i',
          `flite=text='${cleanScript}':voice=${validVoice.id}`,
          '-ar',
          '24000',
          '-ac',
          '1',
          tmpWav,
        ],
        { timeout: 15000 },
      );

      const buffer = await fs.readFile(tmpWav);
      return {
        buffer,
        mimeType: 'audio/wav',
        extension: 'wav',
        durationSeconds: estimateWavDurationSeconds(buffer),
        mode: 'demo',
        provider: this.name,
        note: 'Demo Mode synthesized sample speech locally using FFmpeg flite (not a cloud AI voice).',
      };
    } catch {
      throw new Error(
        'Demo speech synthesizer requires FFmpeg with libflite, or configure a real TTS provider.',
      );
    } finally {
      await fs.unlink(tmpWav).catch(() => undefined);
    }
  }
}

export class GeminiTTSProvider implements TTSProvider {
  readonly name: string;
  private readonly model: string;

  constructor(model = 'gemini-3.8-flash-lite-tts') {
    this.model = model;
    this.name = `gemini:${model}`;
  }

  getSupportedVoices(): VoiceOption[] {
    return GEMINI_VOICES;
  }

  async generateSpeech(input: TTSGenerateInput): Promise<TTSGenerateResult> {
    if (!hasGeminiApiKey()) {
      throw new Error('GEMINI_API_KEY is missing. Set GEMINI_API_KEY on the server or enable DEMO_MODE=true.');
    }

    const validVoice = GEMINI_VOICES.find((v) => v.id === input.voiceId) ?? GEMINI_VOICES[0];
    const ttsAi = getGeminiTtsClient();

    const response = await ttsAi.models.generateContent({
      model: this.model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: input.script,
              speechMetadata: {
                style: `Friendly, cheerful, school-safe ${input.style} voiceover for kids`,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: validVoice.id,
            },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('Gemini TTS did not return audio data.');
    }

    const buffer = Buffer.from(base64Audio, 'base64');
    return {
      buffer,
      mimeType: 'audio/wav',
      extension: 'wav',
      durationSeconds: estimateWavDurationSeconds(buffer),
      mode: 'ai',
      provider: this.name,
      note: `Generated with Gemini TTS (${validVoice.label}).`,
    };
  }
}
