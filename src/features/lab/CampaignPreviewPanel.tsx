import { BookmarkCheck, Download, Film, Image as ImageIcon, Mic, RefreshCw } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import type {
  AudioGenerateResponse,
  ImageGenerateResponse,
  MarketingTextResponse,
  SampleProduct,
  SavedCampaign,
  VideoCreateResponse,
} from '../../types/studio';

interface CampaignPreviewPanelProps {
  selectedProduct: SampleProduct;
  productName: string;
  audience: string;
  style: string;
  poster: ImageGenerateResponse | null;
  marketingText: MarketingTextResponse;
  audio: AudioGenerateResponse | null;
  video: VideoCreateResponse | null;
  savedCampaign: SavedCampaign | null;
  savingCampaign: boolean;
  saveError: string | null;
  onRegeneratePoster: () => void;
  onRegenerateText: () => void;
  onRegenerateAudio: () => void;
  onRegenerateVideo: () => void;
  onSaveCampaign: () => void;
}

export function CampaignPreviewPanel({
  selectedProduct,
  productName,
  audience,
  style,
  poster,
  marketingText,
  audio,
  video,
  savedCampaign,
  savingCampaign,
  saveError,
  onRegeneratePoster,
  onRegenerateText,
  onRegenerateAudio,
  onRegenerateVideo,
  onSaveCampaign,
}: CampaignPreviewPanelProps) {
  const hasAnyContent = Boolean(
    poster || marketingText.headline.trim() || marketingText.script.trim() || audio || video,
  );

  return (
    <section id="step-h" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="font-mono text-xs text-blue-700">Step H · Final Showcase</p>
          <h2 className="text-2xl font-bold text-slate-900">Final Campaign Preview</h2>
          <p className="text-sm text-slate-600">
            Review your poster, headline, script, voiceover, and promo video together before downloading.
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveCampaign}
          disabled={!hasAnyContent || savingCampaign}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
          {savingCampaign ? 'Saving Snapshot...' : 'Save Campaign Snapshot'}
        </button>
      </div>

      {saveError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800" role="alert">
          {saveError}
        </div>
      )}

      {savedCampaign && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          <strong className="font-semibold">Campaign saved!</strong> Snapshot ID:{' '}
          <span className="font-mono text-xs">{savedCampaign.id}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Poster Showcase */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-mono text-slate-600 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Campaign Poster · {poster ? (poster.mode === 'demo' ? 'Demo Mode Sample' : 'AI Generated') : 'Product Preview'}
            </p>
            <button
              type="button"
              onClick={onRegeneratePoster}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              Regenerate
            </button>
          </div>

          <div className="aspect-[3/4] rounded-lg overflow-hidden bg-white border border-slate-200">
            <SafeImage
              src={poster?.imageUrl || selectedProduct.imageUrl}
              alt={`Campaign poster for ${productName}`}
              className="w-full h-full object-contain bg-white"
            />
          </div>

          {poster && (
            <a
              href={poster.downloadUrl}
              download
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download Poster
            </a>
          )}
        </div>

        {/* Right: Marketing Copy + Audio + Video */}
        <div className="lg:col-span-7 space-y-5">
          {/* Marketing Copy */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-mono text-slate-500">
                {productName} · {audience} · {style} style
              </p>
              <button
                type="button"
                onClick={onRegenerateText}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Regenerate Copy
              </button>
            </div>

            <h3 className="text-2xl font-bold text-slate-900">
              {marketingText.headline || 'Generate marketing content in Step E to see your headline'}
            </h3>
            {marketingText.slogan && (
              <p className="text-base font-semibold text-blue-700">{marketingText.slogan}</p>
            )}
            {marketingText.caption && (
              <p className="text-sm text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Caption:</strong> {marketingText.caption}
              </p>
            )}
            {marketingText.script && (
              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-mono text-slate-500 mb-1">Promotional Script</p>
                <p className="text-sm text-slate-700 leading-relaxed italic">“{marketingText.script}”</p>
              </div>
            )}
          </div>

          {/* Voiceover Audio */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-mono text-slate-600 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                Voiceover Audio
                {audio && ` · ${audio.mode === 'demo' ? 'Demo Sample Voice' : 'AI Voice'}`}
                {audio?.durationSeconds ? ` · ${audio.durationSeconds}s` : ''}
              </p>
              <button
                type="button"
                onClick={onRegenerateAudio}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Regenerate
              </button>
            </div>

            {audio ? (
              <div className="space-y-3">
                <audio controls src={audio.audioUrl} className="w-full" />
                <a
                  href={audio.downloadUrl}
                  download
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download Voiceover (.wav)
                </a>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No voiceover generated yet. Create one in Step F to listen and attach it to your video.
              </p>
            )}
          </div>

          {/* Promotional Video */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-mono text-slate-600 flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                Promotional Video (MP4)
                {video ? ` · ${video.durationSeconds}s` : ''}
              </p>
              <button
                type="button"
                onClick={onRegenerateVideo}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                Recreate Video
              </button>
            </div>

            {video ? (
              <div className="space-y-3">
                <video
                  controls
                  src={video.videoUrl}
                  className="w-full rounded-lg border border-slate-200 bg-slate-900 aspect-video"
                />
                <a
                  href={video.downloadUrl}
                  download
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download Campaign Video (.mp4)
                </a>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No promotional video created yet. Click “Create Promotional Video” in Step G when ready.
              </p>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500 border-t border-slate-200 pt-4">
        Student Check: Always read through AI-generated headlines and scripts to verify accuracy and school safety.
      </p>
    </section>
  );
}
