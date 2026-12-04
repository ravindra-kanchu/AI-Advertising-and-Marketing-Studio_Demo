import express from 'express';
import fs from 'node:fs/promises';
import type { AppConfig } from './core/config.ts';
import { logger } from './core/logger.ts';
import { SAMPLE_PRODUCTS } from './data/products.ts';
import {
  createVideoSchema,
  generateAudioSchema,
  generateImageSchema,
  generateTextSchema,
  improvePromptSchema,
  saveCampaignSchema,
} from './schemas/apiSchemas.ts';
import { StudioService } from './services/studioService.ts';
import { FfmpegUnavailableError } from './services/videoService.ts';
import { LocalMediaStorage } from './storage/localStorage.ts';
import { isValidAssetId, validateChildSafeText } from './utils/safety.ts';

interface RateEntry {
  count: number;
  resetAt: number;
}

function createRateLimiter(maxRequests = 80, windowMs = 60_000): express.RequestHandler {
  const hits = new Map<string, RateEntry>();
  return (req, res, next) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const existing = hits.get(ip);
    if (!existing || now > existing.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'You are creating very fast! Please wait a few seconds and try again.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

function mapProviderError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : 'Unexpected server error.';
  if (msg.includes('GEMINI_API_KEY') || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 503,
      message: `${msg} You can use Demo Mode right away without an API key.`,
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini quota or billing limit reached for this capability. You can click "Use Open-Source Demo" for this step or try again shortly.',
    };
  }
  return { status: 500, message: msg };
}

export function createApp(config: AppConfig, studioOverride?: StudioService) {
  const app = express();
  const storage = studioOverride?.storage ?? new LocalMediaStorage(config.storageDir);
  const studio = studioOverride ?? new StudioService(config, storage);

  app.use(express.json({ limit: '1mb' }));

  // Explicit CORS policy for local development
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (
      origin &&
      (origin === config.frontendOrigin ||
        origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:'))
    ) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const generationLimiter = createRateLimiter(80, 60_000);

  // Health endpoint — never exposes secrets or raw env var values
  app.get('/api/health', async (_req, res) => {
    try {
      const status = await studio.getHealthStatus();
      res.json(status);
    } catch (error) {
      logger.error('health', 'Health check failed', { error: String(error) });
      res.status(500).json({ status: 'error', error: 'Health check failed' });
    }
  });

  // Fictional sample products catalog
  app.get('/api/products', (_req, res) => {
    res.json({ products: SAMPLE_PRODUCTS });
  });

  // Prompt Master
  app.post('/api/prompts/improve', generationLimiter, async (req, res) => {
    const parsed = improvePromptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid prompt input.' });
      return;
    }

    const safety = validateChildSafeText([
      { label: 'Prompt', value: parsed.data.originalPrompt },
      { label: 'Product Name', value: parsed.data.productName },
      { label: 'Product Description', value: parsed.data.productDescription },
    ]);
    if (!safety.ok) {
      res.status(400).json({ error: safety.message });
      return;
    }

    try {
      const result = await studio.improvePrompt(parsed.data, parsed.data.preferDemo);
      logger.info('prompts', 'Improved student prompt', { provider: result.provider, mode: result.mode });
      res.json(result);
    } catch (error) {
      const mapped = mapProviderError(error);
      logger.error('prompts', 'Prompt improvement failed', { error: mapped.message });
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Story Creator
  app.post('/api/text/generate', generationLimiter, async (req, res) => {
    const parsed = generateTextSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid marketing text request.' });
      return;
    }

    const safety = validateChildSafeText([
      { label: 'Product Name', value: parsed.data.productName },
      { label: 'Description', value: parsed.data.productDescription },
      { label: 'Prompt', value: parsed.data.prompt },
    ]);
    if (!safety.ok) {
      res.status(400).json({ error: safety.message });
      return;
    }

    try {
      const result = await studio.generateMarketingText(parsed.data, parsed.data.preferDemo);
      logger.info('text', 'Generated marketing copy', { provider: result.provider, mode: result.mode });
      res.json(result);
    } catch (error) {
      const mapped = mapProviderError(error);
      logger.error('text', 'Marketing text generation failed', { error: mapped.message });
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // AI Artist
  app.post('/api/images/generate', generationLimiter, async (req, res) => {
    const parsed = generateImageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid poster generation input.' });
      return;
    }

    const safety = validateChildSafeText([
      { label: 'Product Name', value: parsed.data.productName },
      { label: 'Headline', value: parsed.data.headline },
      { label: 'Prompt', value: parsed.data.prompt },
    ]);
    if (!safety.ok) {
      res.status(400).json({ error: safety.message });
      return;
    }

    try {
      const generated = await studio.generatePoster(parsed.data, parsed.data.preferDemo);
      if (generated.buffer.length > config.maxAssetBytes) {
        res.status(413).json({ error: 'Generated image exceeds maximum allowed size.' });
        return;
      }

      const saved = await storage.saveBuffer({
        kind: 'image',
        buffer: generated.buffer,
        mimeType: generated.mimeType,
        extension: generated.extension,
        provider: generated.provider,
        mode: generated.mode,
      });

      logger.info('images', 'Generated poster asset', { assetId: saved.id, mode: saved.mode });
      res.json({
        assetId: saved.id,
        imageUrl: `/api/assets/${saved.id}`,
        downloadUrl: `/api/assets/${saved.id}/download`,
        mimeType: saved.mimeType,
        mode: saved.mode,
        provider: saved.provider,
        note: generated.note,
      });
    } catch (error) {
      const mapped = mapProviderError(error);
      logger.error('images', 'Poster generation failed', { error: mapped.message });
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Supported Voices
  app.get('/api/audio/voices', (req, res) => {
    const preferDemo = req.query.preferDemo === 'true' ? true : req.query.preferDemo === 'false' ? false : undefined;
    res.json(studio.getSupportedVoices(preferDemo));
  });

  // AI Voice Studio
  app.post('/api/audio/generate', generationLimiter, async (req, res) => {
    const parsed = generateAudioSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid voiceover input.' });
      return;
    }

    const safety = validateChildSafeText([{ label: 'Script', value: parsed.data.script }]);
    if (!safety.ok) {
      res.status(400).json({ error: safety.message });
      return;
    }

    try {
      const generated = await studio.generateSpeech(parsed.data, parsed.data.preferDemo);
      if (generated.buffer.length > config.maxAssetBytes) {
        res.status(413).json({ error: 'Generated audio exceeds maximum allowed size.' });
        return;
      }

      const saved = await storage.saveBuffer({
        kind: 'audio',
        buffer: generated.buffer,
        mimeType: generated.mimeType,
        extension: generated.extension,
        provider: generated.provider,
        mode: generated.mode,
      });

      logger.info('audio', 'Generated voiceover asset', { assetId: saved.id, mode: saved.mode });
      res.json({
        assetId: saved.id,
        audioUrl: `/api/assets/${saved.id}`,
        downloadUrl: `/api/assets/${saved.id}/download`,
        durationSeconds: generated.durationSeconds,
        mimeType: saved.mimeType,
        mode: saved.mode,
        provider: saved.provider,
        note: generated.note,
      });
    } catch (error) {
      const mapped = mapProviderError(error);
      logger.error('audio', 'Voiceover generation failed', { error: mapped.message });
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // AI Video Studio (FFmpeg assembly)
  app.post('/api/videos/create', generationLimiter, async (req, res) => {
    const parsed = createVideoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid video creation request.' });
      return;
    }

    const safety = validateChildSafeText([
      { label: 'Headline', value: parsed.data.headline },
      { label: 'Caption', value: parsed.data.caption },
    ]);
    if (!safety.ok) {
      res.status(400).json({ error: safety.message });
      return;
    }

    if (parsed.data.posterAssetId && !isValidAssetId(parsed.data.posterAssetId)) {
      res.status(400).json({ error: 'Invalid poster asset ID.' });
      return;
    }
    if (parsed.data.audioAssetId && !isValidAssetId(parsed.data.audioAssetId)) {
      res.status(400).json({ error: 'Invalid audio asset ID.' });
      return;
    }

    try {
      const composed = await studio.videoService.createCampaignVideo(parsed.data);
      const saved = await storage.saveBuffer({
        kind: 'video',
        buffer: composed.buffer,
        mimeType: 'video/mp4',
        extension: 'mp4',
        provider: composed.provider,
        mode: 'demo',
      });

      logger.info('videos', 'Created promotional video', {
        assetId: saved.id,
        durationSeconds: composed.durationSeconds,
      });

      res.json({
        assetId: saved.id,
        videoUrl: `/api/assets/${saved.id}`,
        downloadUrl: `/api/assets/${saved.id}/download`,
        status: 'ready',
        durationSeconds: composed.durationSeconds,
        usedAudio: composed.usedAudio,
        provider: composed.provider,
        note: composed.note,
      });
    } catch (error) {
      if (error instanceof FfmpegUnavailableError) {
        logger.warn('videos', 'FFmpeg unavailable', { error: error.message });
        res.status(503).json({ error: error.message });
        return;
      }
      const message = error instanceof Error ? error.message : 'Video creation failed.';
      const status = message.includes('could not be found') ? 404 : 500;
      logger.error('videos', 'Video creation failed', { error: message });
      res.status(status).json({ error: message });
    }
  });

  // Campaign persistence
  app.post('/api/campaigns', async (req, res) => {
    const parsed = saveCampaignSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid campaign payload.' });
      return;
    }

    try {
      const saved = await storage.saveCampaign(parsed.data);
      res.status(201).json({ campaign: saved });
    } catch (error) {
      logger.error('campaigns', 'Failed to save campaign', { error: String(error) });
      res.status(500).json({ error: 'Could not save campaign snapshot.' });
    }
  });

  app.get('/api/campaigns', async (_req, res) => {
    try {
      const campaigns = await storage.listCampaigns(12);
      res.json({ campaigns });
    } catch (error) {
      logger.error('campaigns', 'Failed to list campaigns', { error: String(error) });
      res.status(500).json({ error: 'Could not load saved local campaigns.' });
    }
  });

  app.get('/api/campaigns/:campaignId', async (req, res) => {
    const campaign = await storage.getCampaign(req.params.campaignId);
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json({ campaign });
  });

  // Controlled asset serving and download (blocks path traversal)
  app.get('/api/assets/:assetId', async (req, res) => {
    const asset = await storage.getAsset(req.params.assetId);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }

    try {
      const filePath = storage.resolveAssetFilePath(asset);
      await fs.access(filePath);
      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(filePath);
    } catch {
      res.status(404).json({ error: 'Asset file missing on storage.' });
    }
  });

  app.get('/api/assets/:assetId/download', async (req, res) => {
    const asset = await storage.getAsset(req.params.assetId);
    if (!asset) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }

    try {
      const filePath = storage.resolveAssetFilePath(asset);
      await fs.access(filePath);
      res.download(filePath, asset.filename);
    } catch {
      res.status(404).json({ error: 'Asset file missing on storage.' });
    }
  });

  return { app, studio, storage };
}
