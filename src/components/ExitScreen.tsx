import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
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
import { EditorialHeading } from './EditorialHeading.tsx';

interface ExitScreenProps {
  exitKey: ExitKey;
  firstName: string;
  onGoBack: () => void;
  stayConnectedUrl?: string;
}

export function ExitScreen({ exitKey, firstName, onGoBack, stayConnectedUrl }: ExitScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [recommendationsChoice, setRecommendationsChoice] = useState<'idle' | 'yes' | 'no'>('idle');

  const config = EXIT_SCREENS[exitKey];

  useEffect(() => {
    setRecommendationsChoice('idle');
    headingRef.current?.focus();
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
    <div>
      <div className="pb-5 mb-2 border-b border-[var(--cx-rule)]">
        <button type="button" onClick={onGoBack} className="btn-secondary-text -ml-1 -my-2">
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{EXIT_UI_COPY.goBackButton}</span>
        </button>
      </div>

      <section className="pt-5">
        <EditorialHeading
          headingRef={headingRef}
          text={title}
          animateWords={false}
          className="editorial-heading mb-6"
        />

        <p className="editorial-body-calm">{config.body}</p>

        {config.isCrisis ? (
          <>
            <ul className="mt-8 divide-y divide-[var(--cx-rule)] border-t border-b border-[var(--cx-rule)]">
              {CRISIS_RESOURCES.map((resource) => (
                <li
                  key={resource.id}
                  className="min-h-[60px] py-4 text-[17px] leading-[1.55] text-[var(--ink-heading)]"
                >
                  {resource.segments.map((seg, idx) =>
                    seg.href ? (
                      <a
                        key={idx}
                        href={seg.href}
                        aria-label={seg.ariaLabel}
                        target={seg.external ? '_blank' : undefined}
                        rel={seg.external ? 'noopener noreferrer' : undefined}
                        className="inline-block py-1 font-semibold text-[var(--ink-heading)] underline decoration-2 underline-offset-4 hover:opacity-70 transition-opacity"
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

            {config.closingLine ? (
              <p className="editorial-body-calm mt-8">{config.closingLine}</p>
            ) : null}
          </>
        ) : (
          <>
            {showStayConnected ? (
              <div className="mt-8">
                <a
                  href={effectiveStayConnectedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary w-full sm:w-auto px-9"
                >
                  {EXIT_UI_COPY.stayConnectedButton}
                </a>
              </div>
            ) : null}

            {nonCrisisRecommendations.length > 0 && recommendationsChoice !== 'no' ? (
              <div className="mt-10 pt-8 border-t border-[var(--line)]">
                {recommendationsChoice === 'idle' ? (
                  <div>
                    <p className="editorial-body-calm mb-5">
                      {EXIT_UI_COPY.recommendationsQuestion}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRecommendationsChoice('yes')}
                        className="option-surface flex items-center justify-center min-h-[54px] px-6 text-[15px] font-medium text-[var(--ink-heading)] cursor-pointer"
                      >
                        {EXIT_UI_COPY.recommendationsYes}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecommendationsChoice('no')}
                        className="option-surface flex items-center justify-center min-h-[54px] px-6 text-[15px] font-medium text-[var(--ink-body)] cursor-pointer"
                      >
                        {EXIT_UI_COPY.recommendationsNo}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--ink-heading)] mb-4">
                      {EXIT_UI_COPY.recommendationsHeading}
                    </h2>
                    <ul className="space-y-3">
                      {nonCrisisRecommendations.map((item) => (
                        <li key={item.url}>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="option-surface flex items-center justify-between gap-3 w-full min-h-[56px] px-4 py-3.5 text-[var(--ink-heading)]"
                          >
                            <span className="text-[16px] font-medium leading-snug">
                              {item.name}
                            </span>
                            <ExternalLink
                              className="w-4 h-4 text-[var(--ink-body)] shrink-0"
                              aria-hidden="true"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
