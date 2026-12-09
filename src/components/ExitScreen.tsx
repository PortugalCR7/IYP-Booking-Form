import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  CRISIS_RESOURCES,
  EXIT_SCREENS,
  EXIT_UI_COPY,
  RECOMMENDATIONS,
  STAY_CONNECTED_URL,
  type ExitKey,
  type NonCrisisExitKey,
} from '../config/applicationConfig.ts';
import { interpolateTemplate, isSafeHttpUrl } from '../lib/validation.ts';
import { Plate } from './Art.tsx';

interface ExitScreenProps {
  exitKey: ExitKey;
  firstName: string;
  stayConnectedUrl?: string;
}

export function ExitScreen({ exitKey, firstName, stayConnectedUrl }: ExitScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [recommendationsChoice, setRecommendationsChoice] = useState<'idle' | 'yes' | 'no'>('idle');

  const config = EXIT_SCREENS[exitKey];

  useEffect(() => {
    setRecommendationsChoice('idle');
    headingRef.current?.focus({ preventScroll: true });
  }, [exitKey]);

  const title = config.title.includes('{first_name}')
    ? firstName.trim()
      ? interpolateTemplate(config.title, { first_name: firstName.trim() })
      : config.title.replace(', {first_name}', '')
    : config.title;

  const nonCrisisRecommendations = config.isCrisis
    ? []
    : RECOMMENDATIONS[exitKey as NonCrisisExitKey].filter((item) => isSafeHttpUrl(item.url));

  const effectiveStayConnectedUrl = (stayConnectedUrl ?? STAY_CONNECTED_URL).trim();
  const showStayConnected = !config.isCrisis && isSafeHttpUrl(effectiveStayConnectedUrl);

  return (
    <section className="bf-exit" data-crisis={config.isCrisis} aria-labelledby="bf-exit-title">
      {config.isCrisis ? null : <Plate name="guide" className="bf-plate--small" />}
      <h1 id="bf-exit-title" ref={headingRef} tabIndex={-1} data-screen-heading className="bf-title">
        {title}
      </h1>
      <p className="cx-body bf-calm">{config.body}</p>

      {config.isCrisis ? (
        <>
          <ul className="bf-resources">
            {CRISIS_RESOURCES.map((resource) => (
              <li key={resource.id}>
                {resource.segments.map((seg, idx) =>
                  seg.href ? (
                    <a
                      key={idx}
                      href={seg.href}
                      aria-label={seg.ariaLabel}
                      target={seg.external ? '_blank' : undefined}
                      rel={seg.external ? 'noopener noreferrer' : undefined}
                      className="bf-resource-link"
                    >
                      {seg.text}
                    </a>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </li>
            ))}
          </ul>
          {config.closingLine ? <p className="cx-body bf-calm">{config.closingLine}</p> : null}
        </>
      ) : (
        <>
          {showStayConnected ? (
            <div className="bf-actions">
              <a href={effectiveStayConnectedUrl} target="_blank" rel="noopener noreferrer" className="cx-btn cx-btn--primary bf-btn">
                {EXIT_UI_COPY.stayConnectedButton}
              </a>
            </div>
          ) : null}

          {nonCrisisRecommendations.length > 0 && recommendationsChoice !== 'no' ? (
            <div className="bf-section">
              {recommendationsChoice === 'idle' ? (
                <>
                  <p className="cx-body bf-calm">{EXIT_UI_COPY.recommendationsQuestion}</p>
                  <div className="bf-actions">
                    <button type="button" onClick={() => setRecommendationsChoice('yes')} className="cx-btn cx-btn--secondary bf-btn">
                      {EXIT_UI_COPY.recommendationsYes}
                    </button>
                    <button type="button" onClick={() => setRecommendationsChoice('no')} className="bf-link">
                      {EXIT_UI_COPY.recommendationsNo}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="cx-eyebrow bf-eyebrow">{EXIT_UI_COPY.recommendationsHeading}</h2>
                  <ul className="bf-resources">
                    {nonCrisisRecommendations.map((item) => (
                      <li key={item.url}>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="bf-resource-link bf-resource-link--row">
                          <span>{item.name}</span>
                          <ExternalLink className="bf-icon" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
