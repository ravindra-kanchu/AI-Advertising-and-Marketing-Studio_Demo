import { ArrowRight, Film, Image as ImageIcon, Mic, PenTool, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

interface CapabilityInfo {
  id: string;
  name: string;
  summary: string;
  input: string;
  output: string;
  exampleInput: string;
  exampleOutput: string;
  honestNote?: string;
  icon: typeof ImageIcon;
}

const CAPABILITIES: CapabilityInfo[] = [
  {
    id: 'ai-artist',
    name: 'AI Artist',
    summary: 'Turns a written picture idea into an advertising poster showing the product and background.',
    input: 'Your improved poster prompt, product name, and chosen visual style.',
    output: 'A poster image saved safely in the studio that you can preview or download.',
    exampleInput: '"Create a colourful advertisement for a school bag with a bright classroom background."',
    exampleOutput: 'A bright 3:4 classroom poster featuring the RocketPack School Bag with a clean headline banner.',
    honestNote: 'When image billing is unavailable, the studio composes a clean poster locally using product artwork and open-source FFmpeg.',
    icon: ImageIcon,
  },
  {
    id: 'story-creator',
    name: 'Story Creator',
    summary: 'Writes catchy headlines, slogans, social captions, product descriptions, and short spoken scripts.',
    input: 'Product details, who the ad is for (target audience), advertising style, and your creative idea.',
    output: 'Structured marketing copy with five editable parts ready for your campaign.',
    exampleInput: '"Write a fun, short advertisement for a school bag for primary school children."',
    exampleOutput: 'Headline, slogan, short caption, product blurb, and a 10–15 second voiceover script.',
    icon: PenTool,
  },
  {
    id: 'video-studio',
    name: 'AI Video Studio',
    summary: 'Assembles a real 10–15 second promotional MP4 video from your campaign assets.',
    input: 'Your poster or product image, headline, short caption, and optional voiceover audio.',
    output: 'A playable MP4 video file with smooth zoom motion and on-screen text banners.',
    exampleInput: 'RocketPack poster + "Meet RocketPack!" headline + 12-second voiceover recording.',
    exampleOutput: 'A smooth 1280x720 MP4 commercial you can watch and download.',
    honestNote:
      'How it works honestly: This studio composes real MP4 videos using open-source FFmpeg (image + text + zoom + audio), rather than generative text-to-video AI.',
    icon: Film,
  },
  {
    id: 'prompt-master',
    name: 'Prompt Master',
    summary: 'Coaches you to write clearer instructions for AI without changing your original product or idea.',
    input: 'Your rough first prompt, product name, target audience, and advertising style.',
    output: 'An improved prompt, a simple explanation of what got clearer, and 5 helpful detail ideas (subject, style, audience, background, mood).',
    exampleInput: '"Make a nice ad for my school bag."',
    exampleOutput:
      '"Feature RocketPack School Bag in the center for primary school students in a colourful classroom bathed in warm sunlight."',
    icon: Sparkles,
  },
  {
    id: 'voice-studio',
    name: 'AI Voice Studio',
    summary: 'Reads your promotional campaign script aloud into a playable audio file.',
    input: 'Your editable promotional script, a supported voice choice, and supported language.',
    output: 'A playable WAV audio voiceover with duration info and download button.',
    exampleInput: '"Hey explorers! Have you seen the RocketPack School Bag? Ready for every school adventure!"',
    exampleOutput: 'A clear 10-second spoken audio track ready to attach to your promotional video.',
    honestNote:
      'Only voices supported by the currently active voice engine are shown. Without an API key, speech is synthesized locally with open-source FFmpeg flite.',
    icon: Mic,
  },
];

export function AIBehindScenesPage() {
  const [selectedId, setSelectedId] = useState<string>('ai-artist');
  const active = CAPABILITIES.find((c) => c.id === selectedId) ?? CAPABILITIES[0];
  const ActiveIcon = active.icon;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <header className="space-y-3 max-w-3xl">
        <p className="text-sm font-medium text-blue-700">Section 02 · Meet Your Five AI Helpers</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          AI Behind the Scenes
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          An advertising campaign is too big for just one tool. Inside our studio, five specialized assistants work together —
          each taking a clear input and producing one helpful piece of your campaign.
        </p>
      </header>

      {/* Interactive Assistant Selector */}
      <section className="space-y-6" aria-label="Interactive capability explorer">
        <div className="flex flex-wrap gap-2 p-1.5 bg-slate-200/70 rounded-xl w-fit">
          {CAPABILITIES.map((cap) => {
            const isSelected = cap.id === selectedId;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setSelectedId(cap.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cap.name}
              </button>
            );
          })}
        </div>

        {/* Active Capability Spotlight */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="space-y-1">
              <p className="font-mono text-xs font-medium text-blue-700">
                Studio Assistant
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-3">
                <ActiveIcon className="w-6 h-6 text-blue-600 shrink-0" aria-hidden="true" />
                {active.name}
              </h2>
            </div>
            <Link
              to="/lab"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Try {active.name} in Lab
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="text-base sm:text-lg text-slate-700 leading-relaxed">{active.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-slate-500">What Input It Receives</p>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed">{active.input}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
              <p className="text-xs font-mono uppercase tracking-wider text-slate-500">What Output It Creates</p>
              <p className="text-sm sm:text-base text-slate-800 leading-relaxed">{active.output}</p>
            </div>
          </div>

          <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-5 space-y-3">
            <p className="text-xs font-mono text-blue-800">Simple Example</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-slate-900 mb-1">Student Input</p>
                <p className="text-slate-700 italic">{active.exampleInput}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 mb-1">Studio Result</p>
                <p className="text-slate-700">{active.exampleOutput}</p>
              </div>
            </div>
          </div>

          {active.honestNote && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
              <strong className="font-semibold">Good to know: </strong>
              {active.honestNote}
            </div>
          )}
        </div>
      </section>

      {/* Complete 5-Card Reference Grid */}
      <section className="space-y-5" aria-labelledby="all-capabilities-heading">
        <h2 id="all-capabilities-heading" className="text-2xl font-bold text-slate-900">
          All Five Capabilities at a Glance
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <article
                key={cap.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500">Studio Assistant</span>
                    <Icon className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{cap.name}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{cap.summary}</p>
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <p>
                      <strong className="text-slate-800">Input:</strong> {cap.input}
                    </p>
                    <p>
                      <strong className="text-slate-800">Output:</strong> {cap.output}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(cap.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                >
                  Inspect example →
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
