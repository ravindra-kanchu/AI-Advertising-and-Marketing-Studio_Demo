import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../app.ts';
import type { AppConfig } from '../core/config.ts';

let baseUrl = '';
let server: ReturnType<ReturnType<typeof createApp>['app']['listen']>;
let tempStorageDir = '';

function makeConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    appEnv: 'test',
    demoMode: true,
    port: 0,
    frontendOrigin: 'http://localhost:3000',
    textProvider: 'demo',
    textModel: 'gemini-4-hydrogen',
    imageProvider: 'demo',
    imageModel: 'gemini-3.1-flash-lite-image',
    ttsProvider: 'demo',
    ttsModel: 'gemini-3.8-flash-lite-tts',
    storageDir: tempStorageDir,
    ffmpegPath: 'ffmpeg',
    maxAssetBytes: 25 * 1024 * 1024,
    ...overrides,
  };
}

before(async () => {
  tempStorageDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-studio-test-'));
  const { app } = createApp(makeConfig());
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await fs.rm(tempStorageDir, { recursive: true, force: true });
});

test('GET /api/health returns status without exposing secrets', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.status, 'ok');
  assert.equal(body.demoMode, true);
  assert.equal('GEMINI_API_KEY' in body, false);
});

test('POST /api/prompts/improve works in demo mode and preserves product', async () => {
  const res = await fetch(`${baseUrl}/api/prompts/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      originalPrompt: 'Create a bright ad for a school bag',
      productName: 'RocketPack School Bag',
      productDescription: 'Blue and yellow school backpack',
      audience: 'Primary School Students (Ages 7-10)',
      style: 'colourful',
    }),
  });
  assert.equal(res.status, 200);
  const data = (await res.json()) as { improvedPrompt: string; explanation: string; mode: string };
  assert.equal(data.mode, 'demo');
  assert.match(data.improvedPrompt, /RocketPack School Bag/);
  assert.ok(data.explanation.length > 10);
});

test('POST /api/text/generate returns structured marketing content in demo mode', async () => {
  const res = await fetch(`${baseUrl}/api/text/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: 'school-bag',
      productName: 'RocketPack School Bag',
      productDescription: 'Blue and yellow backpack with padded straps',
      audience: 'Primary School Students (Ages 7-10)',
      style: 'fun',
      prompt: 'Fun ad for kids starting a new school term',
    }),
  });
  assert.equal(res.status, 200);
  const data = (await res.json()) as Record<string, string>;
  assert.ok(data.headline);
  assert.ok(data.slogan);
  assert.ok(data.caption);
  assert.ok(data.description);
  assert.ok(data.script);
});

test('Rejects invalid payloads and personal info in prompts', async () => {
  const shortRes = await fetch(`${baseUrl}/api/prompts/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      originalPrompt: 'hi',
      productName: 'Bag',
      audience: 'Kids',
      style: 'fun',
    }),
  });
  assert.equal(shortRes.status, 400);

  const piiRes = await fetch(`${baseUrl}/api/prompts/improve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      originalPrompt: 'Contact me at student@example.com for a school bag',
      productName: 'RocketPack School Bag',
      audience: 'Primary School Students (Ages 7-10)',
      style: 'fun',
    }),
  });
  assert.equal(piiRes.status, 400);
});

test('Generates poster, audio, and MP4 video assets and serves/downloads safely', async () => {
  const imgRes = await fetch(`${baseUrl}/api/images/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: 'school-bag',
      productName: 'RocketPack School Bag',
      headline: 'Ready For Class!',
      prompt: 'Colourful classroom school bag poster',
      style: 'colourful',
    }),
  });
  assert.equal(imgRes.status, 200);
  const imgData = (await imgRes.json()) as { assetId: string; imageUrl: string; downloadUrl: string };
  assert.ok(imgData.assetId);

  const assetFetch = await fetch(`${baseUrl}${imgData.imageUrl}`);
  assert.equal(assetFetch.status, 200);

  const audioRes = await fetch(`${baseUrl}/api/audio/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      script: 'Meet the RocketPack School Bag, ready for every school adventure!',
      voiceId: 'slt',
      language: 'en-US',
      style: 'friendly',
    }),
  });
  assert.equal(audioRes.status, 200);
  const audioData = (await audioRes.json()) as { assetId: string; audioUrl: string };
  assert.ok(audioData.assetId);

  const videoRes = await fetch(`${baseUrl}/api/videos/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: 'school-bag',
      posterAssetId: imgData.assetId,
      audioAssetId: audioData.assetId,
      headline: 'Meet RocketPack!',
      caption: 'Light on shoulders, ready for school.',
      style: 'colourful',
      durationSeconds: 10,
    }),
  });
  assert.equal(videoRes.status, 200);
  const videoData = (await videoRes.json()) as { assetId: string; videoUrl: string; status: string };
  assert.equal(videoData.status, 'ready');

  const invalidAssetRes = await fetch(`${baseUrl}/api/assets/..%2F..%2Fetc%2Fpasswd`);
  assert.equal(invalidAssetRes.status, 404);
});

test('Returns clear error when Gemini provider is enabled without GEMINI_API_KEY', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const noKeyDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-studio-nokey-'));
  const { app } = createApp(
    makeConfig({
      demoMode: false,
      textProvider: 'gemini',
      storageDir: noKeyDir,
    }),
  );

  const srv = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = srv.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${addr.port}/api/prompts/improve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalPrompt: 'Create a bright school bag ad',
        productName: 'RocketPack School Bag',
        audience: 'Primary School Students (Ages 7-10)',
        style: 'colourful',
      }),
    });
    assert.equal(res.status, 503);
    const data = (await res.json()) as { error: string };
    assert.match(data.error, /GEMINI_API_KEY/);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    await new Promise<void>((resolve) => srv.close(() => resolve()));
    await fs.rm(noKeyDir, { recursive: true, force: true });
  }
});

test('Returns 503 when FFmpeg is unavailable for video creation', async () => {
  const noFfmpegDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-studio-noffmpeg-'));
  const { app } = createApp(
    makeConfig({
      ffmpegPath: '/nonexistent/ffmpeg-missing',
      storageDir: noFfmpegDir,
    }),
  );

  const srv = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = srv.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${addr.port}/api/videos/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: 'school-bag',
        headline: 'Meet RocketPack!',
        caption: 'Ready for class.',
        style: 'colourful',
      }),
    });
    assert.equal(res.status, 503);
    const data = (await res.json()) as { error: string };
    assert.match(data.error, /FFmpeg/i);
  } finally {
    await new Promise<void>((resolve) => srv.close(() => resolve()));
    await fs.rm(noFfmpegDir, { recursive: true, force: true });
  }
});

test('loadConfig auto-activates Gemini when only GEMINI_API_KEY is set in env', async () => {
  const { loadConfig } = await import('../core/config.ts');
  const prevKey = process.env.GEMINI_API_KEY;
  const prevDemo = process.env.DEMO_MODE;
  delete process.env.DEMO_MODE;
  process.env.GEMINI_API_KEY = 'test-key-value';

  try {
    const cfg = loadConfig();
    assert.equal(cfg.demoMode, false);
    assert.equal(cfg.textProvider, 'gemini');
    assert.equal(cfg.imageProvider, 'gemini');
    assert.equal(cfg.ttsProvider, 'gemini');
    assert.ok(cfg.storageDir.endsWith('genrated_temp'));
  } finally {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
    if (prevDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = prevDemo;
  }
});

test('StudioService automatically falls back to open-source local engines when LLM tokens/quota run out', async () => {
  const { StudioService } = await import('../services/studioService.ts');
  const { LocalMediaStorage } = await import('../storage/localStorage.ts');
  const fallbackDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-studio-fallback-'));
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-value';

  try {
    const cfg = makeConfig({
      demoMode: false,
      textProvider: 'gemini',
      imageProvider: 'gemini',
      ttsProvider: 'gemini',
      storageDir: fallbackDir,
    });
    const localStorage = new LocalMediaStorage(fallbackDir);
    const quotaError = new Error('429 RESOURCE_EXHAUSTED: quota exceeded for tokens');
    const studio = new StudioService(cfg, localStorage, {
      geminiText: {
        name: 'mock-gemini-text',
        improvePrompt: async () => {
          throw quotaError;
        },
        generateMarketingText: async () => {
          throw quotaError;
        },
      },
      geminiImage: {
        name: 'mock-gemini-image',
        generatePoster: async () => {
          throw quotaError;
        },
      },
      geminiTts: {
        name: 'mock-gemini-tts',
        getSupportedVoices: () => [],
        generateSpeech: async () => {
          throw quotaError;
        },
      },
    });

    const promptRes = await studio.improvePrompt({
      originalPrompt: 'Make a bright school bag ad',
      productName: 'RocketPack School Bag',
      productDescription: 'Blue backpack',
      audience: 'Primary School Students (Ages 7-10)',
      style: 'colourful',
    });
    assert.equal(promptRes.mode, 'demo');
    assert.equal(promptRes.provider, 'opensource-fallback-text');

    const posterRes = await studio.generatePoster({
      productId: 'school-bag',
      productName: 'RocketPack School Bag',
      prompt: 'Classroom poster',
      style: 'colourful',
    });
    assert.equal(posterRes.mode, 'demo');
    assert.equal(posterRes.provider, 'opensource-ffmpeg-poster');
    assert.ok(posterRes.buffer.length > 0);
  } finally {
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
    await fs.rm(fallbackDir, { recursive: true, force: true });
  }
});

test('POST /api/campaigns saves locally and GET /api/campaigns lists saved campaigns', async () => {
  const saveRes = await fetch(`${baseUrl}/api/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productId: 'school-bag',
      productName: 'RocketPack School Bag',
      productDescription: 'Blue and yellow backpack',
      audience: 'Primary School Students (Ages 7-10)',
      style: 'colourful',
      originalPrompt: 'Bright school bag poster',
      improvedPrompt: 'Bright classroom school bag poster',
      headline: 'Meet RocketPack!',
      slogan: 'Built for school!',
      caption: 'Ready for class.',
      description: 'Sturdy school backpack.',
      script: 'Grab your RocketPack today!',
    }),
  });
  assert.equal(saveRes.status, 201);
  const { campaign } = (await saveRes.json()) as { campaign: { id: string } };
  assert.ok(campaign.id);

  const listRes = await fetch(`${baseUrl}/api/campaigns`);
  assert.equal(listRes.status, 200);
  const { campaigns } = (await listRes.json()) as { campaigns: Array<{ id: string }> };
  assert.ok(campaigns.some((c) => c.id === campaign.id));
});


