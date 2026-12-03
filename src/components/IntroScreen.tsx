import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { INTRO_CONFIG } from '../config/applicationConfig.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { ThresholdArches } from './ThresholdArches.tsx';

interface IntroScreenProps {
  onBegin: () => void;
  focusHeading?: boolean;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

function splitIntoHeroLines(title: string): string[] {
  const words = title.split(' ');
  if (words.length <= 3) return [title];
  // Group cleanly into 3 dramatic editorial lines while preserving exact verbatim words
  // "Meet Your Guide at the Threshold" -> ["Meet Your", "Guide at", "the Threshold"]
  if (words.length === 6) {
    return [
      `${words[0]} ${words[1]}`,
      `${words[2]} ${words[3]}`,
      `${words[4]} ${words[5]}`,
    ];
  }
  const perLine = Math.ceil(words.length / 3);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += perLine) {
    lines.push(words.slice(i, i + perLine).join(' '));
  }
  return lines;
}

export function IntroScreen({ onBegin, focusHeading = false }: IntroScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (focusHeading) {
      headingRef.current?.focus();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [focusHeading]);

  const handleBeginClick = () => {
    if (opening) return;
    if (prefersReducedMotion) {
      onBegin();
      return;
    }
    setOpening(true);
    timerRef.current = setTimeout(() => {
      onBegin();
    }, 340);
  };

  const heroLines = splitIntoHeroLines(INTRO_CONFIG.title);

  return (
    <div className="w-full max-w-[1120px] mx-auto relative py-6 sm:py-10 lg:py-12">
      <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
        {/* Abstract sculptural nested arches behind/beside the hero heading */}
        <div
          aria-hidden="true"
          className="pointer-events-none lg:col-span-5 lg:col-start-8 lg:row-start-1 flex justify-center lg:justify-end order-1 lg:order-2 -mb-24 sm:-mb-28 lg:mb-0 opacity-85 lg:opacity-100"
        >
          <ThresholdArches
            opening={opening}
            interactive={!opening}
            className="w-[240px] h-[300px] sm:w-[320px] sm:h-[400px] lg:w-[400px] lg:h-[520px]"
          />
        </div>

        {/* Hero editorial typography & magnetic CTA */}
        <motion.div
          className="relative z-10 lg:col-span-8 lg:col-start-1 lg:row-start-1 order-2 lg:order-1"
          animate={
            opening
              ? prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -12, scale: 0.98 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
        >
          <p className="editorial-micro mb-5 sm:mb-7">{INTRO_CONFIG.eyebrow}</p>

          <h1
            ref={headingRef}
            tabIndex={-1}
            data-screen-heading
            aria-label={INTRO_CONFIG.title}
            className="hero-heading mb-7 sm:mb-9"
          >
            {heroLines.map((line, idx) => (
              <span key={idx} aria-hidden="true" className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  className="block will-change-transform"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { y: '108%', opacity: 0 }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { y: '0%', opacity: 1 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.25 }
                      : {
                          duration: 0.62,
                          delay: idx * 0.09,
                          ease: EASE_EDITORIAL,
                        }
                  }
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <div className="max-w-[500px]">
            <p className="editorial-body mb-5">{INTRO_CONFIG.body}</p>
            <p className="editorial-helper tabular-nums mb-8 sm:mb-10">{INTRO_CONFIG.meta}</p>

            <MagneticButton
              type="button"
              onClick={handleBeginClick}
              disabled={opening}
              className="w-full sm:w-auto min-h-[56px] h-[56px] px-11 text-[16px]"
            >
              {INTRO_CONFIG.buttonLabel}
            </MagneticButton>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
