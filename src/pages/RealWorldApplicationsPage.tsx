import { ArrowRight, BookOpen, Building2, CheckCircle2, Clapperboard, ShoppingBag, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';

const APPLICATIONS = [
  {
    title: 'Digital Marketing Companies',
    category: 'Creative Agencies',
    description:
      'Marketing teams brainstorm dozens of poster concepts, test catchy slogans for different audiences, and draft voiceover scripts in minutes before designers polish the final ad.',
    example: 'Drafting 5 kid-friendly taglines for a new bicycle helmet launch.',
    icon: Building2,
  },
  {
    title: 'Product and Retail Companies',
    category: 'Shops & Brands',
    description:
      'Toy makers, backpack designers, and shoe brands create seasonal posters and short product intro videos so shoppers can understand what makes an item helpful.',
    example: 'Making a back-to-school backpack showcase with clear feature captions.',
    icon: ShoppingBag,
  },
  {
    title: 'Educational Content Creation',
    category: 'Schools & Learning Apps',
    description:
      'Teachers and museum educators turn science facts into illustrated story cards, narrated audio guides for students who prefer listening, and quick recap clips.',
    example: 'Recording an audio summary for a school science fair poster.',
    icon: BookOpen,
  },
  {
    title: 'Restaurants and Small Businesses',
    category: 'Local Neighborhood Shops',
    description:
      'Neighborhood bakeries, bookstores, and family cafes create colorful weekend specials posters without needing an expensive film crew.',
    example: 'Designing a cheerful weekend pancake special flyer with a short caption.',
    icon: Utensils,
  },
  {
    title: 'Video and Social Media Content Creators',
    category: 'Creators & Storytellers',
    description:
      'Creators use prompt coaching to plan clear storyboards, generate crisp voiceovers for tutorials, and combine images with captions into short clips.',
    example: 'Building a 15-second craft tutorial intro with narrated captions.',
    icon: Clapperboard,
  },
];

const RECAP_POINTS = [
  {
    title: 'AI can create images',
    detail: 'With clear prompts, AI Artist turns written descriptions into visual posters.',
  },
  {
    title: 'AI can write stories and captions',
    detail: 'Story Creator turns product facts into headlines, slogans, and short spoken scripts.',
  },
  {
    title: 'AI can improve instructions',
    detail: 'Prompt Master helps turn rough ideas into specific, detailed instructions.',
  },
  {
    title: 'AI can generate speech',
    detail: 'AI Voice Studio transforms written scripts into clear, playable spoken audio.',
  },
  {
    title: 'AI tools can work together to create a campaign',
    detail: 'Combining visuals, writing, speech, and video editing makes one complete story.',
  },
];

export function RealWorldApplicationsPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      <header className="space-y-3 max-w-3xl">
        <p className="text-sm font-medium text-blue-700">Section 04 · Beyond the Classroom</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Real-World Applications
        </h1>
        <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
          The same creative workflow you practice in this studio is used every day by designers, teachers, small shops, and
          storytellers around the world — always with people checking the facts and guiding the style.
        </p>
      </header>

      {/* Five Real-World Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Real-world AI advertising applications">
        {APPLICATIONS.map((app) => {
          const Icon = app.icon;
          return (
            <article
              key={app.title}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">{app.category}</span>
                  <Icon className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">{app.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{app.description}</p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">Example: </span>
                {app.example}
              </div>
            </article>
          );
        })}
      </section>

      {/* What Did You Learn Recap */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6" aria-labelledby="recap-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <p className="text-sm font-medium text-emerald-700">Student Recap</p>
            <h2 id="recap-heading" className="text-2xl sm:text-3xl font-bold text-slate-900">
              What Did You Learn?
            </h2>
          </div>
          <Link
            to="/lab"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            Build Another Campaign
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {RECAP_POINTS.map((point, index) => (
            <div key={point.title} className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-xs font-medium tabular-nums">Takeaway 0{index + 1}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{point.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{point.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
