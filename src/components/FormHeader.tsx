import { TOTAL_QUESTIONS } from '../config/applicationConfig.ts';
import type { CodexTheme } from '../lib/theme.ts';

export function formatStepCounter(current: number, total: number): string {
  return `${String(current).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
}

/** One tick per question, as in /discover: done = ink, current = pulsing gold. */
function Progress({ stepNumber }: { stepNumber: number }) {
  return (
    <div
      className="bf-progress"
      role="progressbar"
      aria-label="Application progress"
      aria-valuemin={1}
      aria-valuemax={TOTAL_QUESTIONS}
      aria-valuenow={stepNumber}
      aria-valuetext={`Question ${stepNumber} of ${TOTAL_QUESTIONS}`}
    >
      {Array.from({ length: TOTAL_QUESTIONS }, (_, i) => {
        const n = i + 1;
        const state = n < stepNumber ? 'done' : n === stepNumber ? 'current' : 'todo';
        return <span key={n} className="bf-tick" data-state={state} />;
      })}
    </div>
  );
}

export function ThemeToggle({ theme, onToggle }: { theme: CodexTheme; onToggle: () => void }) {
  const label = theme === 'parchment' ? 'Switch to ink night' : 'Switch to parchment';
  return (
    <button type="button" className="bf-icon-btn" onClick={onToggle} aria-label={label} title={label}>
      {theme === 'parchment' ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
    </button>
  );
}

interface FormHeaderProps {
  theme: CodexTheme;
  onToggleTheme: () => void;
  /** Question number (1-9) when on a question; shows the ticks and counter. */
  stepNumber?: number;
  /** Centre label when not on a question (e.g. the calendar). */
  label?: string;
  backLabel?: string;
  onBack?: () => void;
}

/** Sticky header shared with /discover: Back · label · theme toggle, progress ticks above. */
export function FormHeader({ theme, onToggleTheme, stepNumber, label, backLabel, onBack }: FormHeaderProps) {
  const centre = stepNumber ? formatStepCounter(stepNumber, TOTAL_QUESTIONS) : (label ?? '');
  return (
    <header className="bf-header">
      {stepNumber ? <Progress stepNumber={stepNumber} /> : null}
      <div className="bf-header-row">
        <div>
          {onBack ? (
            <button type="button" className="bf-link bf-back" onClick={onBack}>
              <span aria-hidden="true">←</span> {backLabel}
            </button>
          ) : (
            <span className="bf-wordmark">Ignite Your Purpose</span>
          )}
        </div>
        <span className="bf-header-label tabular-nums" aria-hidden={stepNumber ? true : undefined}>
          {centre}
        </span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
