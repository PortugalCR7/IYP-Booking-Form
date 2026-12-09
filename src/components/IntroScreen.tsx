import { useEffect, useRef } from 'react';
import { INTRO_CONFIG } from '../config/applicationConfig.ts';
import { Arrow, Plate, Sky } from './Art.tsx';

interface IntroScreenProps {
  onBegin: () => void;
  focusHeading?: boolean;
}

/** Splits "Meet Your Guide at the Threshold" so the last two words take the script accent. */
function splitAccent(title: string): [string, string] {
  const words = title.split(' ');
  if (words.length < 4) return [title, ''];
  return [words.slice(0, -2).join(' '), words.slice(-2).join(' ')];
}

/** The threshold: the /discover welcome layout, with the v2 threshold etching as the plate. */
export function IntroScreen({ onBegin, focusHeading = false }: IntroScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [lead, accent] = splitAccent(INTRO_CONFIG.title);

  useEffect(() => {
    if (focusHeading) headingRef.current?.focus({ preventScroll: true });
  }, [focusHeading]);

  return (
    <section className="bf-welcome" aria-labelledby="bf-welcome-title">
      <Sky />
      <div className="bf-welcome-art">
        <Plate name="threshold" />
      </div>
      <div className="bf-welcome-copy">
        <p className="cx-eyebrow bf-eyebrow bf-rise">{INTRO_CONFIG.eyebrow}</p>
        <h1
          id="bf-welcome-title"
          ref={headingRef}
          tabIndex={-1}
          data-screen-heading
          className="cx-display cx-display--md bf-headline bf-rise"
        >
          {lead}
          {accent ? (
            <>
              {' '}
              <em className="cx-script">{accent}</em>
            </>
          ) : null}
        </h1>
        <p className="cx-lead bf-lead bf-rise">{INTRO_CONFIG.body}</p>
        <div className="bf-actions bf-rise">
          <button type="button" className="cx-btn cx-btn--primary bf-btn" onClick={onBegin}>
            {INTRO_CONFIG.buttonLabel} <Arrow />
          </button>
        </div>
        <p className="bf-muted bf-rise bf-welcome-meta">{INTRO_CONFIG.meta}</p>
      </div>
    </section>
  );
}
