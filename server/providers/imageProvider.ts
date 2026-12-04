import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { getGeminiClient, hasGeminiApiKey } from '../core/geminiClient.ts';
import { findProductById, resolveProductImagePath } from '../data/products.ts';
import { resolveFfmpegExecutable } from '../services/videoService.ts';
import { sanitizeSingleLineText } from '../utils/safety.ts';
import type { ImageGenerateInput, ImageGenerateResult, ImageProvider } from './base.ts';

const execFileAsync = promisify(execFile);

const LIBERATION_BOLD = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';
const LIBERATION_REGULAR = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf';

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

const STYLE_PALETTES: Record<string, { bg: string; band: string; accent: string }> = {
  fun: { bg: '#FFF7ED', band: '#EA580C', accent: '#1E293B' },
  colourful: { bg: '#EFF6FF', band: '#2563EB', accent: '#0F172A' },
  modern: { bg: '#F8FAFC', band: '#0F172A', accent: '#0284C7' },
  sporty: { bg: '#ECFDF5', band: '#059669', accent: '#0F172A' },
  friendly: { bg: '#FEFCE8', band: '#D97706', accent: '#1E293B' },
};

export class DemoImageProvider implements ImageProvider {
  readonly name = 'demo-poster-studio';
  private readonly ffmpegPath: string;

  constructor(ffmpegPath = 'ffmpeg') {
    this.ffmpegPath = ffmpegPath;
  }

  async generatePoster(input: ImageGenerateInput): Promise<ImageGenerateResult> {
    const product = findProductById(input.productId);
    const sourceImagePath = resolveProductImagePath(input.productId);
    const palette = STYLE_PALETTES[input.style] ?? STYLE_PALETTES.colourful;
    const bandColor = product?.accentHex ?? palette.band;

    const headline = escapeDrawtext(
      sanitizeSingleLineText(input.headline || input.productName, 36) || 'Student Campaign',
    );
    const subline = escapeDrawtext(
      sanitizeSingleLineText(`${input.style.toUpperCase()} EDITION  |  CAMPAIGN POSTER`, 58),
    );
    const footerLine = escapeDrawtext(
      sanitizeSingleLineText(input.prompt, 64),
    );

    const tmpOut = path.join(os.tmpdir(), `poster-${Date.now()}-${Math.random().toString(16).slice(2)}.png`);

    try {
      const ffmpegBin = await resolveFfmpegExecutable(this.ffmpegPath, true);
      if (!ffmpegBin) {
        throw new Error('FFmpeg executable not available');
      }

      const hasBoldFont = await fs
        .access(LIBERATION_BOLD)
        .then(() => true)
        .catch(() => false);
      const fontBoldArg = hasBoldFont ? `:fontfile='${LIBERATION_BOLD}'` : '';
      const fontRegArg = hasBoldFont ? `:fontfile='${LIBERATION_REGULAR}'` : '';

      const drawTextChain = hasBoldFont
        ? `drawtext=text='${subline}'${fontRegArg}:fontcolor=white:fontsize=22:x=(w-text_w)/2:y=34,` +
          `drawtext=text='${headline}'${fontBoldArg}:fontcolor=white:fontsize=44:x=(w-text_w)/2:y=78,` +
          `drawtext=text='${escapeDrawtext(sanitizeSingleLineText(input.productName, 40))}'${fontBoldArg}:fontcolor=${palette.accent}:fontsize=34:x=92:y=922,` +
          `drawtext=text='${footerLine}'${fontRegArg}:fontcolor=#475569:fontsize=21:x=92:y=985,` +
          `drawtext=text='OPEN-SOURCE POSTER STUDIO'${fontBoldArg}:fontcolor=${bandColor}:fontsize=20:x=92:y=1052`
        : '';

      const filterComplex = [
        `color=c=${palette.bg}:s=960x1200[bg]`,
        `[0:v]scale=840:630:force_original_aspect_ratio=decrease,pad=840:630:(ow-iw)/2:(oh-ih)/2:color=white[prod]`,
        `[bg][prod]overlay=60:220[with_prod]`,
        `[with_prod]drawbox=x=0:y=0:w=960:h=160:color=${bandColor}:t=fill,` +
          `drawbox=x=60:890:w=840:h=220:color=white:t=fill,` +
          `drawbox=x=60:890:w=840:h=220:color=${bandColor}:t=4` +
          (drawTextChain ? `,${drawTextChain}` : '') +
          `[out]`,
      ].join(';');

      await execFileAsync(
        ffmpegBin,
        [
          '-y',
          '-i',
          sourceImagePath,
          '-filter_complex',
          filterComplex,
          '-map',
          '[out]',
          '-frames:v',
          '1',
          tmpOut,
        ],
        { timeout: 15000 },
      );

      const buffer = await fs.readFile(tmpOut);
      return {
        buffer,
        mimeType: 'image/png',
        extension: 'png',
        mode: 'demo',
        provider: this.name,
        note: 'Poster composed locally with open-source FFmpeg.',
      };
    } catch {
      const fallbackBuffer = await fs.readFile(sourceImagePath);
      return {
        buffer: fallbackBuffer,
        mimeType: 'image/jpeg',
        extension: 'jpg',
        mode: 'demo',
        provider: `${this.name}-static`,
        note: 'Loaded local product artwork for your campaign poster.',
      };
    } finally {
      await fs.unlink(tmpOut).catch(() => undefined);
    }
  }
}

export class GeminiImageProvider implements ImageProvider {
  readonly name: string;
  private readonly model: string;

  constructor(model = 'gemini-3.1-flash-lite-image') {
    this.model = model;
    this.name = `gemini:${model}`;
  }

  async generatePoster(input: ImageGenerateInput): Promise<ImageGenerateResult> {
    if (!hasGeminiApiKey()) {
      throw new Error('GEMINI_API_KEY is missing. Set GEMINI_API_KEY on the server or enable DEMO_MODE=true.');
    }

    const ai = getGeminiClient();
    const safePrompt =
      `Create a bright, cheerful, school-safe advertising poster for "${input.productName}" in a ${input.style} style. ` +
      `${input.prompt}. Clean commercial layout, zero personal information, kid-friendly aesthetic.`;

    const response = await ai.models.generateContent({
      model: this.model,
      contents: {
        parts: [{ text: safePrompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: '3:4',
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mimeType = part.inlineData.mimeType ?? 'image/png';
        const extension = mimeType.includes('jpeg') ? 'jpg' : mimeType.includes('webp') ? 'webp' : 'png';
        return {
          buffer: Buffer.from(part.inlineData.data, 'base64'),
          mimeType,
          extension,
          mode: 'ai',
          provider: this.name,
          note: 'Generated with Gemini image generation.',
        };
      }
    }

    throw new Error('Image provider did not return an image. Check API quota or switch to Demo Mode.');
  }
}
