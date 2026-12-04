const BLOCKED_CONTENT_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
    reason: 'Please do not include email addresses or personal contact details.',
  },
  {
    pattern: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/,
    reason: 'Please do not include phone numbers in your campaign.',
  },
  {
    pattern: /\b(kill|murder|weapon|gun|knife|bomb|blood|violence|alcohol|beer|wine|cigarette|vape|gamble|casino|drugs?)\b/i,
    reason: 'Keep your campaign friendly and school-safe for kids.',
  },
  {
    pattern: /\b(guaranteed cure|100% medical|miracle weight loss|get rich quick)\b/i,
    reason: 'Avoid misleading or deceptive advertising claims.',
  },
];

export const SCHOOL_SAFE_SYSTEM_GUARDRAIL =
  'You are a friendly educational assistant helping school students create safe, positive, age-appropriate advertisements for fictional school and everyday products. Never generate violent, sexual, discriminatory, deceptive, or unsafe content, and never ask for or output personal information.';

export function validateChildSafeText(fields: Array<{ label: string; value: string | undefined }>): {
  ok: boolean;
  message?: string;
} {
  for (const field of fields) {
    const raw = (field.value ?? '').trim();
    if (!raw) continue;
    for (const rule of BLOCKED_CONTENT_PATTERNS) {
      if (rule.pattern.test(raw)) {
        return {
          ok: false,
          message: `${field.label}: ${rule.reason}`,
        };
      }
    }
  }
  return { ok: true };
}

export function sanitizeSingleLineText(value: string, maxLen = 120): string {
  return value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_AUDIO_MIME = new Set(['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3']);
const ALLOWED_VIDEO_MIME = new Set(['video/mp4']);

export function isAllowedAssetMime(kind: 'image' | 'audio' | 'video', mimeType: string): boolean {
  const normalized = mimeType.toLowerCase().split(';')[0].trim();
  if (kind === 'image') return ALLOWED_IMAGE_MIME.has(normalized);
  if (kind === 'audio') return ALLOWED_AUDIO_MIME.has(normalized);
  return ALLOWED_VIDEO_MIME.has(normalized);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidAssetId(assetId: string): boolean {
  return UUID_REGEX.test(assetId);
}
