export type AssetKind = 'image' | 'audio' | 'video';

export interface StoredAsset {
  id: string;
  kind: AssetKind;
  mimeType: string;
  filename: string;
  relativePath: string;
  byteSize: number;
  provider: string;
  mode: 'demo' | 'ai';
  createdAt: string;
}

export interface CampaignRecord {
  id: string;
  productId: string;
  productName: string;
  productDescription: string;
  audience: string;
  style: string;
  originalPrompt: string;
  improvedPrompt: string;
  headline: string;
  slogan: string;
  caption: string;
  description: string;
  script: string;
  posterAssetId?: string;
  audioAssetId?: string;
  videoAssetId?: string;
  createdAt: string;
}

export interface MediaStorage {
  saveBuffer(params: {
    kind: AssetKind;
    buffer: Buffer;
    mimeType: string;
    extension: string;
    provider: string;
    mode: 'demo' | 'ai';
  }): Promise<StoredAsset>;
  getAsset(assetId: string): Promise<StoredAsset | null>;
  resolveAssetFilePath(asset: StoredAsset): string;
  saveCampaign(input: Omit<CampaignRecord, 'id' | 'createdAt'>): Promise<CampaignRecord>;
  getCampaign(campaignId: string): Promise<CampaignRecord | null>;
  listCampaigns(limit?: number): Promise<CampaignRecord[]>;
}
