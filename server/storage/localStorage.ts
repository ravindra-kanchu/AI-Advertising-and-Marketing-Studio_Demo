import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isAllowedAssetMime, isValidAssetId } from '../utils/safety.ts';
import type { AssetKind, CampaignRecord, MediaStorage, StoredAsset } from './base.ts';

export class LocalMediaStorage implements MediaStorage {
  private readonly rootDir: string;
  private readonly db: DatabaseSync;

  constructor(storageDir: string) {
    this.rootDir = path.resolve(storageDir);
    // Ensure directory exists synchronously before opening SQLite database
    fsSync.mkdirSync(this.rootDir, { recursive: true });
    for (const folder of ['images', 'audio', 'videos']) {
      fsSync.mkdirSync(path.join(this.rootDir, folder), { recursive: true });
    }

    const dbPath = path.join(this.rootDir, 'studio.db');
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS assets (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        filename TEXT NOT NULL,
        relative_path TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        provider TEXT NOT NULL,
        mode TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS campaigns (
        id TEXT PRIMARY KEY,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        product_description TEXT NOT NULL,
        audience TEXT NOT NULL,
        style TEXT NOT NULL,
        original_prompt TEXT NOT NULL,
        improved_prompt TEXT NOT NULL,
        headline TEXT NOT NULL,
        slogan TEXT NOT NULL,
        caption TEXT NOT NULL,
        description TEXT NOT NULL,
        script TEXT NOT NULL,
        poster_asset_id TEXT,
        audio_asset_id TEXT,
        video_asset_id TEXT,
        created_at TEXT NOT NULL
      );
    `);
  }

  async saveBuffer(params: {
    kind: AssetKind;
    buffer: Buffer;
    mimeType: string;
    extension: string;
    provider: string;
    mode: 'demo' | 'ai';
  }): Promise<StoredAsset> {
    if (!isAllowedAssetMime(params.kind, params.mimeType)) {
      throw new Error(`Unsupported MIME type "${params.mimeType}" for ${params.kind}.`);
    }
    if (params.buffer.length === 0) {
      throw new Error('Generated media buffer is empty.');
    }

    const id = crypto.randomUUID();
    const safeExt = params.extension.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
    const subDir = params.kind === 'image' ? 'images' : params.kind === 'audio' ? 'audio' : 'videos';
    const filename = `${params.kind}-${id}.${safeExt}`;
    const relativePath = path.join(subDir, filename);
    const fullPath = path.resolve(this.rootDir, relativePath);

    if (!fullPath.startsWith(this.rootDir + path.sep)) {
      throw new Error('Invalid asset storage path.');
    }

    await fs.writeFile(fullPath, params.buffer);

    const record: StoredAsset = {
      id,
      kind: params.kind,
      mimeType: params.mimeType,
      filename,
      relativePath,
      byteSize: params.buffer.length,
      provider: params.provider,
      mode: params.mode,
      createdAt: new Date().toISOString(),
    };

    const stmt = this.db.prepare(`
      INSERT INTO assets (id, kind, mime_type, filename, relative_path, byte_size, provider, mode, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      record.id,
      record.kind,
      record.mimeType,
      record.filename,
      record.relativePath,
      record.byteSize,
      record.provider,
      record.mode,
      record.createdAt,
    );

    return record;
  }

  async getAsset(assetId: string): Promise<StoredAsset | null> {
    if (!isValidAssetId(assetId)) {
      return null;
    }
    const stmt = this.db.prepare(`
      SELECT id, kind, mime_type, filename, relative_path, byte_size, provider, mode, created_at
      FROM assets WHERE id = ?
    `);
    const row = stmt.get(assetId) as
      | {
          id: string;
          kind: AssetKind;
          mime_type: string;
          filename: string;
          relative_path: string;
          byte_size: number;
          provider: string;
          mode: 'demo' | 'ai';
          created_at: string;
        }
      | undefined;

    if (!row) return null;

    return {
      id: row.id,
      kind: row.kind,
      mimeType: row.mime_type,
      filename: row.filename,
      relativePath: row.relative_path,
      byteSize: row.byte_size,
      provider: row.provider,
      mode: row.mode,
      createdAt: row.created_at,
    };
  }

  resolveAssetFilePath(asset: StoredAsset): string {
    const resolved = path.resolve(this.rootDir, asset.relativePath);
    if (!resolved.startsWith(this.rootDir + path.sep)) {
      throw new Error('Blocked unsafe asset path resolution.');
    }
    return resolved;
  }

  async saveCampaign(input: Omit<CampaignRecord, 'id' | 'createdAt'>): Promise<CampaignRecord> {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const record: CampaignRecord = {
      id,
      ...input,
      createdAt,
    };

    const stmt = this.db.prepare(`
      INSERT INTO campaigns (
        id, product_id, product_name, product_description, audience, style,
        original_prompt, improved_prompt, headline, slogan, caption, description,
        script, poster_asset_id, audio_asset_id, video_asset_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      record.id,
      record.productId,
      record.productName,
      record.productDescription,
      record.audience,
      record.style,
      record.originalPrompt,
      record.improvedPrompt,
      record.headline,
      record.slogan,
      record.caption,
      record.description,
      record.script,
      record.posterAssetId ?? null,
      record.audioAssetId ?? null,
      record.videoAssetId ?? null,
      record.createdAt,
    );

    return record;
  }

  async getCampaign(campaignId: string): Promise<CampaignRecord | null> {
    if (!isValidAssetId(campaignId)) {
      return null;
    }
    const stmt = this.db.prepare(`
      SELECT id, product_id, product_name, product_description, audience, style,
             original_prompt, improved_prompt, headline, slogan, caption, description,
             script, poster_asset_id, audio_asset_id, video_asset_id, created_at
      FROM campaigns WHERE id = ?
    `);
    const row = stmt.get(campaignId) as
      | {
          id: string;
          product_id: string;
          product_name: string;
          product_description: string;
          audience: string;
          style: string;
          original_prompt: string;
          improved_prompt: string;
          headline: string;
          slogan: string;
          caption: string;
          description: string;
          script: string;
          poster_asset_id: string | null;
          audio_asset_id: string | null;
          video_asset_id: string | null;
          created_at: string;
        }
      | undefined;

    if (!row) return null;

    return {
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      productDescription: row.product_description,
      audience: row.audience,
      style: row.style,
      originalPrompt: row.original_prompt,
      improvedPrompt: row.improved_prompt,
      headline: row.headline,
      slogan: row.slogan,
      caption: row.caption,
      description: row.description,
      script: row.script,
      posterAssetId: row.poster_asset_id ?? undefined,
      audioAssetId: row.audio_asset_id ?? undefined,
      videoAssetId: row.video_asset_id ?? undefined,
      createdAt: row.created_at,
    };
  }

  async listCampaigns(limit = 12): Promise<CampaignRecord[]> {
    const safeLimit = Math.min(50, Math.max(1, limit));
    const stmt = this.db.prepare(`
      SELECT id, product_id, product_name, product_description, audience, style,
             original_prompt, improved_prompt, headline, slogan, caption, description,
             script, poster_asset_id, audio_asset_id, video_asset_id, created_at
      FROM campaigns
      ORDER BY created_at DESC
      LIMIT ?
    `);
    const rows = stmt.all(safeLimit) as Array<{
      id: string;
      product_id: string;
      product_name: string;
      product_description: string;
      audience: string;
      style: string;
      original_prompt: string;
      improved_prompt: string;
      headline: string;
      slogan: string;
      caption: string;
      description: string;
      script: string;
      poster_asset_id: string | null;
      audio_asset_id: string | null;
      video_asset_id: string | null;
      created_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      productName: row.product_name,
      productDescription: row.product_description,
      audience: row.audience,
      style: row.style,
      originalPrompt: row.original_prompt,
      improvedPrompt: row.improved_prompt,
      headline: row.headline,
      slogan: row.slogan,
      caption: row.caption,
      description: row.description,
      script: row.script,
      posterAssetId: row.poster_asset_id ?? undefined,
      audioAssetId: row.audio_asset_id ?? undefined,
      videoAssetId: row.video_asset_id ?? undefined,
      createdAt: row.created_at,
    }));
  }
}
