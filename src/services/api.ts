import type {
  AdvertisingStyle,
  AudioGenerateResponse,
  HealthStatus,
  ImageGenerateResponse,
  MarketingTextResponse,
  PromptImproveResponse,
  SampleProduct,
  SavedCampaign,
  VideoCreateResponse,
  VoicesResponse,
} from '../types/studio';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}.`);
  }
  return data;
}

export const studioApi = {
  getHealth(): Promise<HealthStatus> {
    return requestJson<HealthStatus>('/api/health');
  },

  async getProducts(): Promise<SampleProduct[]> {
    const data = await requestJson<{ products: SampleProduct[] }>('/api/products');
    return data.products;
  },

  improvePrompt(payload: {
    originalPrompt: string;
    productName: string;
    productDescription: string;
    audience: string;
    style: AdvertisingStyle;
    preferDemo?: boolean;
  }): Promise<PromptImproveResponse> {
    return requestJson<PromptImproveResponse>('/api/prompts/improve', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateMarketingText(payload: {
    productId: string;
    productName: string;
    productDescription: string;
    audience: string;
    style: AdvertisingStyle;
    prompt: string;
    preferDemo?: boolean;
  }): Promise<MarketingTextResponse> {
    return requestJson<MarketingTextResponse>('/api/text/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generatePoster(payload: {
    productId: string;
    productName: string;
    headline?: string;
    prompt: string;
    style: AdvertisingStyle;
    preferDemo?: boolean;
  }): Promise<ImageGenerateResponse> {
    return requestJson<ImageGenerateResponse>('/api/images/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getVoices(preferDemo?: boolean): Promise<VoicesResponse> {
    const query = preferDemo === undefined ? '' : `?preferDemo=${String(preferDemo)}`;
    return requestJson<VoicesResponse>(`/api/audio/voices${query}`);
  },

  generateAudio(payload: {
    script: string;
    voiceId: string;
    language: string;
    style: AdvertisingStyle;
    preferDemo?: boolean;
  }): Promise<AudioGenerateResponse> {
    return requestJson<AudioGenerateResponse>('/api/audio/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createVideo(payload: {
    productId: string;
    posterAssetId?: string;
    audioAssetId?: string;
    headline: string;
    caption: string;
    style: AdvertisingStyle;
    durationSeconds?: number;
  }): Promise<VideoCreateResponse> {
    return requestJson<VideoCreateResponse>('/api/videos/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async saveCampaign(payload: Omit<SavedCampaign, 'id' | 'createdAt'>): Promise<SavedCampaign> {
    const data = await requestJson<{ campaign: SavedCampaign }>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.campaign;
  },

  async listCampaigns(): Promise<SavedCampaign[]> {
    const data = await requestJson<{ campaigns: SavedCampaign[] }>('/api/campaigns');
    return data.campaigns;
  },

  async getCampaign(campaignId: string): Promise<SavedCampaign> {
    const data = await requestJson<{ campaign: SavedCampaign }>(`/api/campaigns/${campaignId}`);
    return data.campaign;
  },
};
