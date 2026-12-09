import { useEffect, useRef } from 'react';

interface QuestionHeadingProps {
  focusKey: string;
  stepNumber?: number;
  eyebrow?: string;
  text: string;
  sub?: string;
  helper?: string;
}

/** Diamond numeral (the /discover waypoint), optional eyebrow, the question as a Bodoni title.
 *  The heading takes focus on each step so screen readers announce it. */
export function QuestionHeading({ focusKey, stepNumber, eyebrow, text, sub, helper }: QuestionHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [focusKey]);

  return (
    <div className="bf-question-head">
      {stepNumber ? (
        <span className="bf-numeral" aria-hidden="true">
          {stepNumber}
        </span>
      ) : null}
      {eyebrow ? <p className="cx-eyebrow bf-eyebrow">{eyebrow}</p> : null}
      <h1 ref={headingRef} tabIndex={-1} data-screen-heading className="bf-title">
        {text}
      </h1>
      {sub ? <p className="cx-body bf-sub">{sub}</p> : null}
      {helper ? <p className="bf-muted">{helper}</p> : null}
    </div>
  );
}

/** Diamond marker shared by every option row; filled ink with a check when chosen. */
export function OptionMark({ selected, shape = 'diamond' }: { selected: boolean; shape?: 'diamond' | 'square' }) {
  return (
    <span className="bf-mark" data-shape={shape} data-selected={selected} aria-hidden="true">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 8.5l2.6 2.5L12 5.5" />
      </svg>
    </span>
  );
}
