import { Check } from 'lucide-react';

export interface LabStepStatus {
  id: string;
  code: string;
  label: string;
  completed: boolean;
}

interface CampaignProgressBarProps {
  steps: LabStepStatus[];
  onJumpToStep: (stepId: string) => void;
}

export function CampaignProgressBar({ steps, onJumpToStep }: CampaignProgressBarProps) {
  const completedCount = steps.filter((s) => s.completed).length;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3" aria-label="Campaign progress">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">
          Campaign Progress
        </p>
        <p className="font-mono text-xs text-slate-600 tabular-nums">
          {completedCount} of {steps.length} steps complete
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {steps.map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => onJumpToStep(step.id)}
            className={`flex items-center justify-between gap-1.5 px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              step.completed
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100/70'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span className="truncate">
              <span className="font-mono mr-1">{step.code}</span>
              {step.label}
            </span>
            {step.completed && <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}
