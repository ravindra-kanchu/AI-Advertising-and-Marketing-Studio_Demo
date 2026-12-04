import { ArrowRight, CheckCircle2, Film, Image as ImageIcon, Mic, PenTool, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/common/SafeImage';

interface WorkflowStep {
  number: string;
  title: string;
  shortDesc: string;
  exampleLabel: string;
  exampleDetail: string;
  assistant: string;
  icon: typeof ImageIcon;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    number: '01',
    title: 'Choose a product',
    shortDesc: 'Pick a fictional school or everyday item like the RocketPack School Bag.',
    exampleLabel: 'SunnyGear Pick',
    exampleDetail:
      'Imagine a friendly company called SunnyGear wants to tell students about its new blue-and-yellow school backpack.',
    assistant: 'Student Choice',
    icon: CheckCircle2,
  },
  {
    number: '02',
    title: 'Describe the idea',
    shortDesc: 'Write who the ad is for, pick a style, and refine your instructions with Prompt Master.',
    exampleLabel: 'Rough Prompt → Clear Prompt',
    exampleDetail:
      '"Make a cool school bag ad" grows into "Create a colourful classroom poster showing the RocketPack School Bag for primary students."',
    assistant: 'Prompt Master',
    icon: Sparkles,
  },
  {
    number: '03',
    title: 'Generate poster & text',
    shortDesc: 'AI Artist builds the campaign poster while Story Creator writes a slogan, caption, and script.',
    exampleLabel: 'Poster + Headline',
    exampleDetail:
      'Headline: "Meet RocketPack!" · Caption: "Light on your shoulders, ready for every class and playground adventure."',
    assistant: 'AI Artist & Story Creator',
    icon: PenTool,
  },
  {
    number: '04',
    title: 'Create voiceover',
    shortDesc: 'Turn your short 10-15 second advertisement script into spoken audio.',
    exampleLabel: 'Spoken Narration',
    exampleDetail:
      'AI Voice Studio reads your campaign script aloud in a warm, upbeat voice you can play right in the studio.',
    assistant: 'AI Voice Studio',
    icon: Mic,
  },
  {
    number: '05',
    title: 'Create video',
    shortDesc: 'Combine the poster, headline, captions, smooth zoom motion, and voiceover into an MP4 clip.',
    exampleLabel: '12-Second Promo Clip',
    exampleDetail:
      'AI Video Studio uses FFmpeg to bring your poster, text banners, and voiceover together into one playable video file.',
    assistant: 'AI Video Studio',
    icon: Film,
  },
  {
    number: '06',
    title: 'Preview campaign',
    shortDesc: 'Review every asset side by side, check for accuracy, and download your finished campaign.',
    exampleLabel: 'Complete Student Campaign',
    exampleDetail:
      'You see your poster, slogan, script, voiceover, and promo video together in one showcase — ready to share with your class!',
    assistant: 'Campaign Showcase',
    icon: ImageIcon,
  },
];

export function HowItWorksPage() {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const activeStep = WORKFLOW_STEPS[activeStepIndex];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-2xl p-6 sm:p-10">
          <div className="space-y-5">
            <p className="text-sm font-medium text-blue-700">
              Section 01 · Educational Studio Overview
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              How AI Helps Create an Advertising Campaign
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Suppose a fictional company called <strong className="font-semibold text-slate-900">SunnyGear</strong> wants to
              advertise a brand-new school bag. A great campaign needs five pieces working together: an eye-catching poster,
              a catchy caption, a short story script, a friendly voiceover, and a short promotional video.
            </p>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              In this studio, you stay the creative director! Different AI helpers assist with each piece, and you review
              and edit everything before putting the final campaign together.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/lab"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
            >
              Start in the Interactive Lab
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/ai-behind-the-scenes"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Meet the 5 AI Assistants
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[260px]">
            <SafeImage
              src="/src/assets/images/product_school_bag_1796414877665.jpg"
              alt="Blue and yellow RocketPack school backpack on a bright classroom desk"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 border-t border-slate-200 bg-slate-50/70 space-y-1.5">
            <p className="text-xs font-mono text-slate-500">EXAMPLE CAMPAIGN · ROCKETPACK SCHOOL BAG</p>
            <p className="text-base font-semibold text-slate-900">
              “Light on shoulders, ready for every classroom adventure.”
            </p>
            <p className="text-sm text-slate-600">
              One fictional product becomes a poster, slogan, spoken ad, and 12-second promo video.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 6-Step Workflow */}
      <section className="space-y-6" aria-labelledby="workflow-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-blue-700">Step-by-Step Campaign Journey</p>
            <h2 id="workflow-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Six Simple Steps From Idea to Campaign
            </h2>
          </div>
          <p className="text-sm text-slate-600">Click any step below to see what happens.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKFLOW_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isSelected = idx === activeStepIndex;
            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                aria-pressed={isSelected}
                className={`text-left p-5 rounded-xl border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  isSelected
                    ? 'bg-blue-50/70 border-blue-600 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                    Step {step.number} · {step.assistant}
                  </span>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-1.5">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.shortDesc}</p>
              </button>
            );
          })}
        </div>

        {/* Interactive Detail Drawer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="font-mono text-xs text-blue-700">
              Selected Step {activeStep.number} · {activeStep.exampleLabel}
            </p>
            <h3 className="text-xl font-bold text-slate-900">
              {activeStep.title} — Inside the SunnyGear School Bag Example
            </h3>
            <p className="text-base text-slate-700 leading-relaxed">{activeStep.exampleDetail}</p>
          </div>
          <Link
            to="/lab"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Try This Step in Lab
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Safe Learning Promise */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">1. Fictional Products Only</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every product in the studio is a fun fictional item. You never need to share your name, school, photo, or phone number.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">2. Works Offline in Demo Mode</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Even without paid AI keys, Demo Mode creates sample prompts, marketing scripts, posters, voiceovers, and real MP4 videos.
          </p>
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">3. Humans Stay in Charge</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            AI can make mistakes or give silly answers. You can edit every prompt, headline, and script before finalizing your campaign.
          </p>
        </div>
      </section>
    </div>
  );
}
