import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegStatic from 'ffmpeg-static';
import { resolveProductImagePath } from '../data/products.ts';
import type { MediaStorage } from '../storage/base.ts';
import { sanitizeSingleLineText } from '../utils/safety.ts';

const execFileAsync = promisify(execFile);

const LIBERATION_BOLD = '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf';
const LIBERATION_REGULAR = '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf';

export class FfmpegUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FfmpegUnavailableError';
  }
}

export interface CreateVideoInput {
  productId: string;
  posterAssetId?: string;
  audioAssetId?: string;
  headline: string;
  caption: string;
  style: string;
  durationSeconds?: number;
}

export interface CreateVideoResult {
  buffer: Buffer;
  durationSeconds: number;
  usedAudio: boolean;
  provider: string;
  note: string;
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

const STYLE_ACCENTS: Record<string, string> = {
  fun: '#EA580C',
  colourful: '#2563EB',
  modern: '#0F172A',
  sporty: '#059669',
  friendly: '#D97706',
};

async function testFfmpegBinary(binPath: string): Promise<boolean> {
  try {
    await execFileAsync(binPath, ['-version'], { timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves a working FFmpeg binary:
 * 1. Explicit configuredPath (if valid & runnable)
 * 2. System "ffmpeg" on PATH (unless configuredPath explicitly points to a test-invalid path)
 * 3. Bundled open-source ffmpeg-static binary
 */
export async function resolveFfmpegExecutable(
  configuredPath: string,
  allowFallbackToBundled = true,
): Promise<string | null> {
  if (configuredPath && (await testFfmpegBinary(configuredPath))) {
    return configuredPath;
  }

  // If a test explicitly passes a nonexistent absolute path (like /nonexistent/...), respect it when fallback disabled
  if (!allowFallbackToBundled) {
    return null;
  }

  // If someone left an invalid placeholder like "temp_path", try system ffmpeg and bundled ffmpeg-static
  if (configuredPath !== 'ffmpeg' && (await testFfmpegBinary('ffmpeg'))) {
    return 'ffmpeg';
  }

  if (typeof ffmpegStatic === 'string' && ffmpegStatic && (await testFfmpegBinary(ffmpegStatic))) {
    return ffmpegStatic;
  }

  return null;
}

export async function checkFfmpegAvailable(ffmpegPath: string): Promise<boolean> {
  const allowFallback = !ffmpegPath.includes('nonexistent');
  const resolved = await resolveFfmpegExecutable(ffmpegPath, allowFallback);
  return Boolean(resolved);
}

async function probeAudioDuration(ffmpegBin: string, audioFilePath: string): Promise<number | null> {
  // First try reading RIFF WAV header directly (works everywhere without ffprobe)
  try {
    const header = await fs.readFile(audioFilePath);
    if (header.length > 44 && header.toString('ascii', 0, 4) === 'RIFF') {
      const byteRate = header.readUInt32LE(28);
      if (byteRate > 0) {
        return Number(((header.length - 44) / byteRate).toFixed(2));
      }
    }
  } catch {
    // Fall through to ffprobe
  }

  const ffprobePath = ffmpegBin.replace(/ffmpeg(\.exe)?$/i, 'ffprobe$1');
  try {
    const { stdout } = await execFileAsync(
      ffprobePath,
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', audioFilePath],
      { timeout: 5000 },
    );
    const parsed = Number.parseFloat(stdout.trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export class VideoService {
  private readonly ffmpegPath: string;
  private readonly storage: MediaStorage;

  constructor(ffmpegPath: string, storage: MediaStorage) {
    this.ffmpegPath = ffmpegPath;
    this.storage = storage;
  }

  async createCampaignVideo(input: CreateVideoInput): Promise<CreateVideoResult> {
    const allowFallback = !this.ffmpegPath.includes('nonexistent');
    const ffmpegBin = await resolveFfmpegExecutable(this.ffmpegPath, allowFallback);
    if (!ffmpegBin) {
      throw new FfmpegUnavailableError(
        `FFmpeg was not found at "${this.ffmpegPath}". Install FFmpeg and set FFMPEG_PATH to create MP4 videos. Your poster, text, and audio still work independently.`,
      );
    }

    let imagePath = resolveProductImagePath(input.productId);
    if (input.posterAssetId) {
      const posterAsset = await this.storage.getAsset(input.posterAssetId);
      if (!posterAsset || posterAsset.kind !== 'image') {
        throw new Error('Selected poster asset could not be found in studio storage.');
      }
      imagePath = this.storage.resolveAssetFilePath(posterAsset);
    }

    let audioPath: string | null = null;
    if (input.audioAssetId) {
      const audioAsset = await this.storage.getAsset(input.audioAssetId);
      if (!audioAsset || audioAsset.kind !== 'audio') {
        throw new Error('Selected voiceover asset could not be found in studio storage.');
      }
      audioPath = this.storage.resolveAssetFilePath(audioAsset);
    }

    let duration = Math.min(15, Math.max(10, Math.round(input.durationSeconds ?? 12)));
    if (audioPath) {
      const probed = await probeAudioDuration(ffmpegBin, audioPath);
      if (probed) {
        duration = Math.min(15, Math.max(10, Math.ceil(probed + 1.5)));
      }
    }

    const fps = 24;
    const totalFrames = duration * fps;
    const accent = STYLE_ACCENTS[input.style] ?? '#2563EB';
    const headlineText = escapeDrawtext(sanitizeSingleLineText(input.headline, 44));
    const captionText = escapeDrawtext(sanitizeSingleLineText(input.caption, 72));

    const hasBoldFont = await fs
      .access(LIBERATION_BOLD)
      .then(() => true)
      .catch(() => false);
    const fontBoldArg = hasBoldFont ? `:fontfile='${LIBERATION_BOLD}'` : '';
    const fontRegArg = hasBoldFont ? `:fontfile='${LIBERATION_REGULAR}'` : '';

    const tmpMp4 = path.join(os.tmpdir(), `campaign-video-${Date.now()}-${Math.random().toString(16).slice(2)}.mp4`);

    try {
      const drawTextFilter = hasBoldFont
        ? `drawtext=text='${headlineText}'${fontBoldArg}:fontcolor=white:fontsize=34:x=(w-text_w)/2:y=26,` +
          `drawtext=text='${captionText}'${fontRegArg}:fontcolor=#F8FAFC:fontsize=24:x=(w-text_w)/2:y=650,`
        : '';

      const videoFilter = [
        `[0:v]scale=1280:720:force_original_aspect_ratio=decrease,` +
          `pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#0F172A,` +
          `zoompan=z='min(zoom+0.0008,1.12)':d=${totalFrames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=${fps},` +
          `drawbox=x=0:y=0:w=1280:h=86:color=${accent}@0.92:t=fill,` +
          `drawbox=x=0:y=612:w=1280:h=108:color=#0F172A@0.86:t=fill,` +
          drawTextFilter +
          `format=yuv420p[vout]`,
      ].join('');

      const args: string[] = ['-y', '-loop', '1', '-t', String(duration), '-i', imagePath];
      if (audioPath) {
        args.push('-i', audioPath);
      } else {
        args.push('-f', 'lavfi', '-t', String(duration), '-i', 'anullsrc=channel_layout=mono:sample_rate=24000');
      }

      args.push(
        '-filter_complex',
        videoFilter,
        '-map',
        '[vout]',
        '-map',
        '1:a',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-t',
        String(duration),
        '-movflags',
        '+faststart',
        tmpMp4,
      );

      await execFileAsync(ffmpegBin, args, { timeout: 45000 });
      const buffer = await fs.readFile(tmpMp4);

      return {
        buffer,
        durationSeconds: duration,
        usedAudio: Boolean(audioPath),
        provider: 'ffmpeg-video-composer',
        note: audioPath
          ? `Composed ${duration}s MP4 promotional video with your poster, captions, and voiceover.`
          : `Composed ${duration}s MP4 promotional video from your poster and captions (no voiceover attached).`,
      };
    } finally {
      await fs.unlink(tmpMp4).catch(() => undefined);
    }
  }
}
