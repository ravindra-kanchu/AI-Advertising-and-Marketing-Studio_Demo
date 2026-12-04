import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  PenTool,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SafeImage } from '../components/common/SafeImage';
import { CampaignPreviewPanel } from '../features/lab/CampaignPreviewPanel';
import { CampaignProgressBar, type LabStepStatus } from '../features/lab/CampaignProgressBar';
import { studioApi } from '../services/api';
import {
  AUDIENCE_OPTIONS,
  STYLE_OPTIONS,
  type AdvertisingStyle,
  type AudioGenerateResponse,
  type HealthStatus,
  type ImageGenerateResponse,
  type MarketingTextResponse,
  type PromptImproveResponse,
  type SampleProduct,
  type SavedCampaign,
  type VideoCreateResponse,
  type VoiceOption,
} from '../types/studio';

export function InteractiveLabPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [products, setProducts] = useState<SampleProduct[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  // Mode toggle: Demo Mode is default; only switches to Gemini if server has key configured
  const [preferDemo, setPreferDemo] = useState(true);

  // Step A & B state
  const [selectedProductId, setSelectedProductId] = useState('school-bag');
  const [productName, setProductName] = useState('RocketPack School Bag');
  const [productDescription, setProductDescription] = useState(
    'A bright blue and yellow backpack with padded straps, two bottle pockets, and a fun rocket patch for school days.',
  );
  const [audience, setAudience] = useState<string>(AUDIENCE_OPTIONS[0]);
  const [style, setStyle] = useState<AdvertisingStyle>('colourful');
  const [originalPrompt, setOriginalPrompt] = useState(
    'Create a colourful advertisement for a school bag with a bright classroom background and happy school vibes.',
  );

  // Step C: Prompt Master
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [promptResult, setPromptResult] = useState<PromptImproveResponse | null>(null);
  const [activePrompt, setActivePrompt] = useState(
    'Create a colourful advertisement for a school bag with a bright classroom background and happy school vibes.',
  );
  const [promptAccepted, setPromptAccepted] = useState(false);

  // Step D: Poster
  const [posterLoading, setPosterLoading] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [poster, setPoster] = useState<ImageGenerateResponse | null>(null);

  // Step E: Story Creator
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [marketingText, setMarketingText] = useState<MarketingTextResponse>({
    headline: '',
    slogan: '',
    caption: '',
    description: '',
    script: '',
    mode: 'demo',
    provider: 'demo',
  });
  const [textGenerated, setTextGenerated] = useState(false);

  // Step F: Voiceover
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voicesMeta, setVoicesMeta] = useState<{ mode: 'demo' | 'ai'; provider: string } | null>(null);
  const [selectedVoiceId, setSelectedVoiceId] = useState('');
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audio, setAudio] = useState<AudioGenerateResponse | null>(null);

  // Step G: Video
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [video, setVideo] = useState<VideoCreateResponse | null>(null);

  // Step H: Save Snapshot
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedCampaign, setSavedCampaign] = useState<SavedCampaign | null>(null);

  // Local saved campaigns history (stored in local SQLite)
  const [savedHistory, setSavedHistory] = useState<SavedCampaign[]>([]);

  const LOCAL_DRAFT_KEY = 'ai-marketing-studio:local-draft:v1';

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        setLoadingInit(true);
        const [healthRes, productsRes, campaignsRes] = await Promise.all([
          studioApi.getHealth(),
          studioApi.getProducts(),
          studioApi.listCampaigns().catch(() => [] as SavedCampaign[]),
        ]);
        if (!active) return;
        setHealth(healthRes);
        setPreferDemo(healthRes.demoMode);
        setProducts(productsRes);
        setSavedHistory(campaignsRes);

        // Restore local draft from browser localStorage if present
        let restored = false;
        try {
          const rawDraft = window.localStorage.getItem(LOCAL_DRAFT_KEY);
          if (rawDraft) {
            const draft = JSON.parse(rawDraft) as Partial<{
              selectedProductId: string;
              productName: string;
              productDescription: string;
              audience: string;
              style: AdvertisingStyle;
              originalPrompt: string;
              activePrompt: string;
              marketingText: MarketingTextResponse;
              textGenerated: boolean;
              poster: ImageGenerateResponse | null;
              audio: AudioGenerateResponse | null;
              video: VideoCreateResponse | null;
            }>;
            if (draft.selectedProductId && productsRes.some((p) => p.id === draft.selectedProductId)) {
              setSelectedProductId(draft.selectedProductId);
              if (draft.productName) setProductName(draft.productName);
              if (draft.productDescription) setProductDescription(draft.productDescription);
              if (draft.audience) setAudience(draft.audience);
              if (draft.style) setStyle(draft.style);
              if (draft.originalPrompt) setOriginalPrompt(draft.originalPrompt);
              if (draft.activePrompt) setActivePrompt(draft.activePrompt);
              if (draft.marketingText) setMarketingText(draft.marketingText);
              if (draft.textGenerated) setTextGenerated(true);
              if (draft.poster) setPoster(draft.poster);
              if (draft.audio) setAudio(draft.audio);
              if (draft.video) setVideo(draft.video);
              restored = true;
            }
          }
        } catch {
          // Ignore malformed localStorage draft
        }

        if (!restored && productsRes.length > 0) {
          const first = productsRes[0];
          setSelectedProductId(first.id);
          setProductName(first.name);
          setProductDescription(first.defaultDescription);
          setOriginalPrompt(first.suggestedPrompt);
          setActivePrompt(first.suggestedPrompt);
        }
      } catch (err) {
        if (!active) return;
        setInitError(err instanceof Error ? err.message : 'Could not connect to studio backend.');
      } finally {
        if (active) setLoadingInit(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Automatically save student's working draft to local browser storage
  useEffect(() => {
    if (loadingInit) return;
    try {
      window.localStorage.setItem(
        LOCAL_DRAFT_KEY,
        JSON.stringify({
          selectedProductId,
          productName,
          productDescription,
          audience,
          style,
          originalPrompt,
          activePrompt,
          marketingText,
          textGenerated,
          poster,
          audio,
          video,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    loadingInit,
    selectedProductId,
    productName,
    productDescription,
    audience,
    style,
    originalPrompt,
    activePrompt,
    marketingText,
    textGenerated,
    poster,
    audio,
    video,
  ]);

  useEffect(() => {
    let active = true;
    async function loadVoices() {
      try {
        const res = await studioApi.getVoices(preferDemo);
        if (!active) return;
        setVoices(res.voices);
        setVoicesMeta({ mode: res.mode, provider: res.provider });
        if (res.voices.length > 0) {
          setSelectedVoiceId((current) =>
            res.voices.some((v) => v.id === current) ? current : res.voices[0].id,
          );
        }
      } catch {
        if (!active) return;
        setVoices([]);
      }
    }
    loadVoices();
    return () => {
      active = false;
    };
  }, [preferDemo]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0],
    [products, selectedProductId],
  );

  function handleSelectProduct(product: SampleProduct) {
    setSelectedProductId(product.id);
    setProductName(product.name);
    setProductDescription(product.defaultDescription);
    setOriginalPrompt(product.suggestedPrompt);
    setActivePrompt(product.suggestedPrompt);
    setPromptResult(null);
    setPromptAccepted(false);
    setPoster(null);
    setTextGenerated(false);
    setMarketingText({
      headline: '',
      slogan: '',
      caption: '',
      description: '',
      script: '',
      mode: 'demo',
      provider: 'demo',
    });
    setAudio(null);
    setVideo(null);
    setSavedCampaign(null);
  }

  async function handleImprovePrompt() {
    setPromptLoading(true);
    setPromptError(null);
    try {
      const res = await studioApi.improvePrompt({
        originalPrompt,
        productName,
        productDescription,
        audience,
        style,
        preferDemo,
      });
      setPromptResult(res);
      setActivePrompt(res.improvedPrompt);
      setPromptAccepted(false);
    } catch (err) {
      setPromptError(err instanceof Error ? err.message : 'Could not improve prompt.');
    } finally {
      setPromptLoading(false);
    }
  }

  async function handleGeneratePoster(forceOpenSourceDemo = false) {
    setPosterLoading(true);
    setPosterError(null);
    try {
      const res = await studioApi.generatePoster({
        productId: selectedProductId,
        productName,
        headline: marketingText.headline || productName,
        prompt: activePrompt || originalPrompt,
        style,
        preferDemo: forceOpenSourceDemo ? true : preferDemo,
      });
      setPoster(res);
    } catch (err) {
      setPosterError(err instanceof Error ? err.message : 'Could not generate poster.');
    } finally {
      setPosterLoading(false);
    }
  }

  async function handleGenerateText() {
    setTextLoading(true);
    setTextError(null);
    try {
      const res = await studioApi.generateMarketingText({
        productId: selectedProductId,
        productName,
        productDescription,
        audience,
        style,
        prompt: activePrompt || originalPrompt,
        preferDemo,
      });
      setMarketingText(res);
      setTextGenerated(true);
    } catch (err) {
      setTextError(err instanceof Error ? err.message : 'Could not generate marketing content.');
    } finally {
      setTextLoading(false);
    }
  }

  async function handleGenerateAudio() {
    const scriptToSpeak =
      marketingText.script.trim() ||
      `Meet ${productName}! ${productDescription}`;
    setAudioLoading(true);
    setAudioError(null);
    try {
      const chosenVoice = voices.find((v) => v.id === selectedVoiceId) ?? voices[0];
      const res = await studioApi.generateAudio({
        script: scriptToSpeak,
        voiceId: chosenVoice?.id || 'slt',
        language: chosenVoice?.language || 'en-US',
        style,
        preferDemo,
      });
      setAudio(res);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Could not generate voiceover.');
    } finally {
      setAudioLoading(false);
    }
  }

  async function handleCreateVideo() {
    setVideoLoading(true);
    setVideoError(null);
    try {
      const res = await studioApi.createVideo({
        productId: selectedProductId,
        posterAssetId: poster?.assetId,
        audioAssetId: audio?.assetId,
        headline: marketingText.headline || productName,
        caption: marketingText.caption || marketingText.slogan || productDescription,
        style,
        durationSeconds: 12,
      });
      setVideo(res);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Could not create promotional video.');
    } finally {
      setVideoLoading(false);
    }
  }

  async function handleSaveCampaign() {
    setSavingCampaign(true);
    setSaveError(null);
    try {
      const saved = await studioApi.saveCampaign({
        productId: selectedProductId,
        productName,
        productDescription,
        audience,
        style,
        originalPrompt,
        improvedPrompt: activePrompt,
        headline: marketingText.headline,
        slogan: marketingText.slogan,
        caption: marketingText.caption,
        description: marketingText.description,
        script: marketingText.script,
        posterAssetId: poster?.assetId,
        audioAssetId: audio?.assetId,
        videoAssetId: video?.assetId,
      });
      setSavedCampaign(saved);
      setSavedHistory((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)].slice(0, 12));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save campaign.');
    } finally {
      setSavingCampaign(false);
    }
  }

  function handleLoadSavedCampaign(campaign: SavedCampaign) {
    setSelectedProductId(campaign.productId);
    setProductName(campaign.productName);
    setProductDescription(campaign.productDescription);
    setAudience(campaign.audience);
    setStyle(campaign.style);
    setOriginalPrompt(campaign.originalPrompt);
    setActivePrompt(campaign.improvedPrompt || campaign.originalPrompt);
    setMarketingText({
      headline: campaign.headline,
      slogan: campaign.slogan,
      caption: campaign.caption,
      description: campaign.description,
      script: campaign.script,
      mode: 'demo',
      provider: 'local-saved',
    });
    setTextGenerated(Boolean(campaign.headline || campaign.script));
    setPoster(
      campaign.posterAssetId
        ? {
            assetId: campaign.posterAssetId,
            imageUrl: `/api/assets/${campaign.posterAssetId}`,
            downloadUrl: `/api/assets/${campaign.posterAssetId}/download`,
            mimeType: 'image/png',
            mode: 'demo',
            provider: 'local-saved',
            note: 'Loaded from local storage.',
          }
        : null,
    );
    setAudio(
      campaign.audioAssetId
        ? {
            assetId: campaign.audioAssetId,
            audioUrl: `/api/assets/${campaign.audioAssetId}`,
            downloadUrl: `/api/assets/${campaign.audioAssetId}/download`,
            mimeType: 'audio/wav',
            mode: 'demo',
            provider: 'local-saved',
            note: 'Loaded from local storage.',
          }
        : null,
    );
    setVideo(
      campaign.videoAssetId
        ? {
            assetId: campaign.videoAssetId,
            videoUrl: `/api/assets/${campaign.videoAssetId}`,
            downloadUrl: `/api/assets/${campaign.videoAssetId}/download`,
            status: 'ready',
            durationSeconds: 12,
            usedAudio: Boolean(campaign.audioAssetId),
            provider: 'local-saved',
            note: 'Loaded from local storage.',
          }
        : null,
    );
    setSavedCampaign(campaign);
  }

  function jumpToStep(stepId: string) {
    const el = document.getElementById(stepId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const stepStatuses: LabStepStatus[] = [
    { id: 'step-a', code: 'A', label: 'Product', completed: Boolean(selectedProductId) },
    { id: 'step-b', code: 'B', label: 'Idea', completed: originalPrompt.trim().length >= 5 },
    { id: 'step-c', code: 'C', label: 'Prompt', completed: Boolean(promptResult || promptAccepted) },
    { id: 'step-d', code: 'D', label: 'Poster', completed: Boolean(poster) },
    { id: 'step-e', code: 'E', label: 'Story', completed: textGenerated },
    { id: 'step-f', code: 'F', label: 'Voice', completed: Boolean(audio) },
    { id: 'step-g', code: 'G', label: 'Video', completed: Boolean(video) },
    {
      id: 'step-h',
      code: 'H',
      label: 'Preview',
      completed: Boolean(poster && textGenerated),
    },
  ];

  if (loadingInit) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 flex items-center gap-3 text-slate-700">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" aria-hidden="true" />
          <span className="text-sm font-medium">Loading Interactive AI Lab...</span>
        </div>
      </div>
    );
  }

  if (initError || !selectedProduct) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-2 text-red-900" role="alert">
          <h1 className="text-lg font-bold">Studio Connection Error</h1>
          <p className="text-sm">{initError || 'No sample products were returned by the backend.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      {/* Studio Header & Mode Toolbar */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-medium text-blue-700">Section 03 · Guided Campaign Builder</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Interactive AI Lab
          </h1>
          <p className="text-base text-slate-600">
            Build a complete fictional product campaign step by step. Every AI output can be edited and regenerated.
          </p>
        </div>

        {/* Workspace Mode Selector */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-600 pr-2">
            <p className="font-semibold text-slate-900">
              {preferDemo ? 'Demo Mode Active' : 'Gemini AI Mode Active'}
            </p>
            <p>
              {preferDemo
                ? 'Sample outputs · No API key needed'
                : 'Using server-configured Gemini models'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setPreferDemo(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                preferDemo ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Demo Mode
            </button>
            <button
              type="button"
              disabled={!health?.geminiConfigured}
              onClick={() => setPreferDemo(false)}
              title={
                health?.geminiConfigured
                  ? 'Use configured Gemini AI models'
                  : 'Server GEMINI_API_KEY is not configured'
              }
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
                !preferDemo ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {health?.geminiConfigured ? 'Gemini AI' : 'Gemini AI (Unconfigured)'}
            </button>
          </div>
        </div>
      </header>

      {/* Progress Tracker */}
      <CampaignProgressBar steps={stepStatuses} onJumpToStep={jumpToStep} />

      {/* Local Saved Campaigns Loader */}
      {savedHistory.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-900">Saved Local Campaigns</span> · Stored on this computer
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedHistory.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLoadSavedCampaign(item)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {item.headline || item.productName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step A: Choose a Product */}
      <section id="step-a" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <p className="font-mono text-xs text-blue-700">Step A · Select Fictional Product</p>
          <h2 className="text-2xl font-bold text-slate-900">Choose a Product to Advertise</h2>
          <p className="text-sm text-slate-600">
            Pick one of our six school-safe studio items. Selecting a product loads its starter description and prompt.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => {
            const isSelected = product.id === selectedProductId;
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => handleSelectProduct(product)}
                aria-pressed={isSelected}
                className={`text-left rounded-xl border overflow-hidden transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-600/20 bg-blue-50/30'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 truncate">{product.name}</h3>
                    {isSelected && (
                      <span className="font-mono text-xs font-semibold text-blue-700 shrink-0">Selected</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{product.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step B: Describe the Campaign */}
      <section id="step-b" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-xs text-blue-700">Step B · Campaign Brief</p>
            <h2 className="text-2xl font-bold text-slate-900">Describe Your Campaign Idea</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setOriginalPrompt(selectedProduct.suggestedPrompt);
              setActivePrompt(selectedProduct.suggestedPrompt);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            Use Suggested Prompt
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="product-name" className="block text-sm font-semibold text-slate-800">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              maxLength={80}
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="target-audience" className="block text-sm font-semibold text-slate-800">
              Target Audience
            </label>
            <select
              id="target-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {AUDIENCE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="product-desc" className="block text-sm font-semibold text-slate-800">
            Short Product Description
          </label>
          <textarea
            id="product-desc"
            rows={2}
            maxLength={280}
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold text-slate-800">Advertising Style</span>
          <div className="flex flex-wrap gap-2">
            {STYLE_OPTIONS.map((opt) => {
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                  <span className={`ml-1.5 text-xs ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                    · {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="initial-prompt" className="block text-sm font-semibold text-slate-800">
            Your Initial Campaign Prompt
          </label>
          <textarea
            id="initial-prompt"
            rows={3}
            maxLength={500}
            value={originalPrompt}
            onChange={(e) => {
              setOriginalPrompt(e.target.value);
              if (!promptResult) {
                setActivePrompt(e.target.value);
              }
            }}
            placeholder="Describe what your ad poster and story should look and feel like..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <p className="text-xs text-slate-500">
            Tip: Keep it fun and fictional. Never enter real names, schools, addresses, or phone numbers.
          </p>
        </div>
      </section>

      {/* Step C: Improve the Prompt */}
      <section id="step-c" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs text-blue-700">Step C · Prompt Master</p>
            <h2 className="text-2xl font-bold text-slate-900">Improve Your Prompt</h2>
            <p className="text-sm text-slate-600">
              Prompt Master keeps your original idea and adds clearer details about setting, audience, and mood.
            </p>
          </div>
          <button
            type="button"
            onClick={handleImprovePrompt}
            disabled={promptLoading || originalPrompt.trim().length < 5}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {promptLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            {promptLoading ? 'Improving Prompt...' : 'Improve My Prompt'}
          </button>
        </div>

        {promptError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5" role="alert">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{promptError}</span>
          </div>
        )}

        {promptResult && (
          <div className="space-y-5 pt-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500">
              <span>
                Result Source: {promptResult.mode === 'demo' ? 'Demo Mode · Deterministic Coach' : `AI Generated (${promptResult.provider})`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-600">Original Prompt</p>
                <p className="text-sm text-slate-700 leading-relaxed">{originalPrompt}</p>
              </div>
              <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 space-y-2">
                <label htmlFor="improved-prompt-input" className="block text-xs font-semibold text-blue-900">
                  Improved Prompt (Editable)
                </label>
                <textarea
                  id="improved-prompt-input"
                  rows={4}
                  value={activePrompt}
                  onChange={(e) => {
                    setActivePrompt(e.target.value);
                    setPromptAccepted(false);
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-blue-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <p className="text-sm text-slate-800">
                <strong className="font-semibold">What improved: </strong>
                {promptResult.explanation}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <p className="font-mono text-slate-500">Subject</p>
                  <p className="text-slate-800 font-medium">{promptResult.suggestions.subject}</p>
                </div>
                <div>
                  <p className="font-mono text-slate-500">Style</p>
                  <p className="text-slate-800 font-medium">{promptResult.suggestions.style}</p>
                </div>
                <div>
                  <p className="font-mono text-slate-500">Audience</p>
                  <p className="text-slate-800 font-medium">{promptResult.suggestions.audience}</p>
                </div>
                <div>
                  <p className="font-mono text-slate-500">Background</p>
                  <p className="text-slate-800 font-medium">{promptResult.suggestions.background}</p>
                </div>
                <div>
                  <p className="font-mono text-slate-500">Mood</p>
                  <p className="text-slate-800 font-medium">{promptResult.suggestions.mood}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPromptAccepted(true)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  promptAccepted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {promptAccepted ? 'Improved Prompt Ready' : 'Accept Improved Prompt'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Step D & Step E: Poster + Marketing Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step D: Generate Poster */}
        <section id="step-d" className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-blue-700">Step D · AI Artist</p>
            <h2 className="text-2xl font-bold text-slate-900">Generate Poster</h2>
            <p className="text-sm text-slate-600">
              Creates a campaign poster using your prompt and product artwork.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleGeneratePoster(false)}
              disabled={posterLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {posterLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
              )}
              {posterLoading ? 'Creating Poster...' : poster ? 'Regenerate Poster' : 'Generate Poster'}
            </button>
          </div>

          {posterError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 space-y-2.5" role="alert">
              <p>{posterError}</p>
              <button
                type="button"
                onClick={() => handleGeneratePoster(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-300 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Use Open-Source FFmpeg Poster Instead
              </button>
            </div>
          )}

          {poster ? (
            <div className="space-y-3">
              <div className="text-xs font-mono text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2">
                {poster.mode === 'demo' ? 'Open-Source Local Poster' : 'AI Generated'} — {poster.note}
              </div>
              <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <SafeImage
                  src={poster.imageUrl}
                  alt={`Generated poster for ${productName}`}
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          ) : (
            <div className="aspect-[3/4] rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center p-6 text-center text-sm text-slate-500">
              <ImageIcon className="w-8 h-8 mb-2 text-slate-400" aria-hidden="true" />
              Click “Generate Poster” to compose your campaign poster.
            </div>
          )}
        </section>

        {/* Step E: Generate Marketing Content */}
        <section id="step-e" className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-xs text-blue-700">Step E · Story Creator</p>
              <h2 className="text-2xl font-bold text-slate-900">Generate Marketing Content</h2>
              <p className="text-sm text-slate-600">
                Writes a headline, slogan, caption, description, and 10-15s script you can edit.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateText}
              disabled={textLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {textLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <PenTool className="w-4 h-4" aria-hidden="true" />
              )}
              {textLoading ? 'Writing Copy...' : textGenerated ? 'Regenerate Story' : 'Generate Story & Slogan'}
            </button>
          </div>

          {textError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800" role="alert">
              {textError}
            </div>
          )}

          {textGenerated && (
            <div className="text-xs font-mono text-slate-600">
              Source: {marketingText.mode === 'demo' ? 'Sample Output · Demo Mode' : `AI Generated (${marketingText.provider})`}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="gen-headline" className="block text-xs font-semibold text-slate-700">
                  Headline
                </label>
                <input
                  id="gen-headline"
                  type="text"
                  value={marketingText.headline}
                  onChange={(e) => setMarketingText((prev) => ({ ...prev, headline: e.target.value }))}
                  placeholder="Click Generate Story & Slogan..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="gen-slogan" className="block text-xs font-semibold text-slate-700">
                  Slogan
                </label>
                <input
                  id="gen-slogan"
                  type="text"
                  value={marketingText.slogan}
                  onChange={(e) => setMarketingText((prev) => ({ ...prev, slogan: e.target.value }))}
                  placeholder="Catchy tagline..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="gen-caption" className="block text-xs font-semibold text-slate-700">
                Short Social Caption
              </label>
              <textarea
                id="gen-caption"
                rows={2}
                value={marketingText.caption}
                onChange={(e) => setMarketingText((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="Short campaign caption..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="gen-description" className="block text-xs font-semibold text-slate-700">
                Product Story Description
              </label>
              <textarea
                id="gen-description"
                rows={2}
                value={marketingText.description}
                onChange={(e) => setMarketingText((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Short product description..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="gen-script" className="block text-xs font-semibold text-slate-700">
                Promotional Voiceover Script (10–15 seconds)
              </label>
              <textarea
                id="gen-script"
                rows={3}
                value={marketingText.script}
                onChange={(e) => setMarketingText((prev) => ({ ...prev, script: e.target.value }))}
                placeholder="Spoken script for Step F..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Step F & Step G: Voiceover + Video */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Step F: Voiceover */}
        <section id="step-f" className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-blue-700">Step F · AI Voice Studio</p>
            <h2 className="text-2xl font-bold text-slate-900">Generate Voiceover</h2>
            <p className="text-sm text-slate-600">
              Select a supported voice to read your promotional script aloud.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="voice-select" className="block text-xs font-semibold text-slate-700">
              Supported Voices {voicesMeta ? `(${voicesMeta.mode === 'demo' ? 'Demo Mode' : 'Gemini AI'})` : ''}
            </label>
            <select
              id="voice-select"
              value={selectedVoiceId}
              onChange={(e) => setSelectedVoiceId(e.target.value)}
              disabled={voices.length === 0}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            >
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label} · {voice.tone} ({voice.language})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleGenerateAudio}
            disabled={audioLoading || voices.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {audioLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : audio ? (
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
            {audioLoading ? 'Generating Speech...' : audio ? 'Regenerate Voiceover' : 'Generate Voiceover'}
          </button>

          {audioError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800" role="alert">
              {audioError}
            </div>
          )}

          {audio && (
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-mono text-slate-700">
                {audio.mode === 'demo' ? 'Open-Source Local Voice' : 'AI Voice Generated'} — {audio.note}
              </p>
              <audio controls src={audio.audioUrl} className="w-full" />
            </div>
          )}
        </section>

        {/* Step G: Create Video */}
        <section id="step-g" className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-xs text-blue-700">Step G · AI Video Studio</p>
            <h2 className="text-2xl font-bold text-slate-900">Create Promotional Video</h2>
            <p className="text-sm text-slate-600">
              Combines your poster, headline, caption, smooth zoom motion, and voiceover into a 10–15 second MP4 clip using FFmpeg.
            </p>
          </div>

          {health && !health.ffmpegAvailable && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              FFmpeg is not detected on this server. You can still complete your poster, text, and voiceover campaign independently.
            </div>
          )}

          <button
            type="button"
            onClick={handleCreateVideo}
            disabled={videoLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {videoLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Film className="w-4 h-4" aria-hidden="true" />
            )}
            {videoLoading ? 'Building MP4 Video...' : video ? 'Recreate Promo Video' : 'Create Promotional Video'}
          </button>

          {videoError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800" role="alert">
              {videoError}
            </div>
          )}

          {video && (
            <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-mono text-emerald-800">
                MP4 Ready · {video.durationSeconds}s · {video.note}
              </p>
              <video
                controls
                src={video.videoUrl}
                className="w-full rounded-lg border border-slate-200 bg-slate-900 aspect-video"
              />
            </div>
          )}
        </section>
      </div>

      {/* Step H: Final Campaign Preview */}
      <CampaignPreviewPanel
        selectedProduct={selectedProduct}
        productName={productName}
        audience={audience}
        style={style}
        poster={poster}
        marketingText={marketingText}
        audio={audio}
        video={video}
        savedCampaign={savedCampaign}
        savingCampaign={savingCampaign}
        saveError={saveError}
        onRegeneratePoster={() => handleGeneratePoster(false)}
        onRegenerateText={handleGenerateText}
        onRegenerateAudio={handleGenerateAudio}
        onRegenerateVideo={handleCreateVideo}
        onSaveCampaign={handleSaveCampaign}
      />
    </div>
  );
}
