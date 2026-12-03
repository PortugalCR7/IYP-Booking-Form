import { type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface EditorialHeadingProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
  text: string;
  animateWords?: boolean;
  className?: string;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export function EditorialHeading({
  headingRef,
  text,
  animateWords = true,
  className = 'editorial-heading mb-4',
}: EditorialHeadingProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!animateWords || prefersReducedMotion) {
    return (
      <h1 ref={headingRef} tabIndex={-1} data-screen-heading className={className}>
        {text}
      </h1>
    );
  }

  const words = text.split(' ');

  return (
    <h1
      ref={headingRef}
      tabIndex={-1}
      data-screen-heading
      aria-label={text}
      className={className}
    >
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} aria-hidden="true" className="inline-block mr-[0.26em] last:mr-0">
          <motion.span
            className="inline-block will-change-transform"
            initial={{ opacity: 0, y: 16, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{
              duration: 0.42,
              delay: Math.min(idx * 0.04, 0.48),
              ease: EASE_EDITORIAL,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}
