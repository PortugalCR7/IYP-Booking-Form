import type { Transition, Variants } from 'motion/react';

/** Same curves and timings as /discover (src/features/discover/lib/motion.ts in IYP_v2). */
export const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/** Step to step: out up 8px/300ms, in from 12px below/400ms. Reduced motion: 200ms crossfade. */
export function stepVariants(reduced: boolean): Variants {
  if (reduced) {
    const t: Transition = { duration: 0.2 };
    return { initial: { opacity: 0 }, animate: { opacity: 1, transition: t }, exit: { opacity: 0, transition: t } };
  }
  return {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
    exit: { opacity: 0, y: -8, transition: { duration: 0.3, ease: EASE } },
  };
}

/** Crossing into the calendar: the quiz's chapter "ember bloom" (dim, then the page appears). */
export function thresholdVariants(reduced: boolean): Variants {
  if (reduced) return stepVariants(true);
  return {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.6, delay: 0.3, ease: EASE } },
    exit: { opacity: 0, transition: { duration: 0.4, ease: EASE } },
  };
}
