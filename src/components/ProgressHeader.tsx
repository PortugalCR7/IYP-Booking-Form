import { ArrowLeft } from 'lucide-react';
import { TOTAL_QUESTIONS, UI_COPY } from '../config/applicationConfig.ts';

interface ProgressHeaderProps {
  stepNumber: number;
  counterNote?: string;
  onBack: () => void;
}

export function formatStepCounter(current: number, total: number): string {
  const paddedCurrent = String(current).padStart(2, '0');
  const paddedTotal = String(total).padStart(2, '0');
  return `${paddedCurrent} / ${paddedTotal}`;
}

export function TopProgressHairline({ stepNumber }: { stepNumber: number }) {
  const progressPercent = Math.min(100, Math.max(0, (stepNumber / TOTAL_QUESTIONS) * 100));
  const counterLabel = formatStepCounter(stepNumber, TOTAL_QUESTIONS);

  return (
    <div
      className="fixed top-0 left-0 right-0 z-40 h-[2px] bg-[var(--cx-rule-soft)] pointer-events-none"
      role="progressbar"
      aria-valuenow={stepNumber}
      aria-valuemin={1}
      aria-valuemax={TOTAL_QUESTIONS}
      aria-label={counterLabel}
    >
      <div
        className="relative h-full bg-[var(--cx-ink)] transition-all duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ width: `${progressPercent}%` }}
      >
        {/* Small glowing head at the leading edge */}
        <span
          aria-hidden="true"
          className="absolute right-0 top-1/2 -translate-y-1/2 w-[10px] h-[4px] rounded-full bg-[var(--cx-gold-bright)]"
          style={{
            boxShadow:
              '0 0 10px 2px color-mix(in srgb, var(--cx-gold-bright) 55%, transparent), 0 0 4px 1px color-mix(in srgb, var(--cx-paper) 90%, transparent)',
          }}
        />
      </div>
    </div>
  );
}

export function ProgressHeader({ stepNumber, counterNote, onBack }: ProgressHeaderProps) {
  const counterLabel = formatStepCounter(stepNumber, TOTAL_QUESTIONS);

  return (
    <div className="flex items-start justify-between gap-4 pb-6 mb-2 border-b border-[var(--cx-rule)]">
      <button
        type="button"
        onClick={onBack}
        className="btn-secondary-text -ml-1 -my-2"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{UI_COPY.backButton}</span>
      </button>

      <div className="flex flex-col items-end justify-center text-right min-h-[36px] pt-1">
        <span className="editorial-micro tabular-nums whitespace-nowrap">{counterLabel}</span>
        {counterNote ? (
          <span className="text-[15px] text-[var(--ink-helper)] mt-1 leading-snug">
            {counterNote}
          </span>
        ) : null}
      </div>
    </div>
  );
}
