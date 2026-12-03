import { type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface StepShellProps {
  stepKey: string;
  stepIndex: number;
  showGhosts?: boolean;
  calmBorder?: boolean;
  isCrisis?: boolean;
  stepNumber?: number;
  children: ReactNode;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export function StepShell({
  stepKey,
  stepIndex,
  showGhosts = true,
  calmBorder = false,
  isCrisis = false,
  stepNumber,
  children,
}: StepShellProps) {
  const prefersReducedMotion = useReducedMotion();
  const usePlainFade = Boolean(prefersReducedMotion || isCrisis || calmBorder);

  // Subtle alternating page-stack shifts when stepping forward/back (±2° tilt, bounded for 360px safety)
  const dir = stepIndex % 2 === 0 ? 1 : -1;
  const leftTilt = -2 + (stepIndex % 3) * 0.25 * dir;
  const rightTilt = 2 - (stepIndex % 3) * 0.25 * dir;
  const ghostShift = prefersReducedMotion ? 0 : dir * 4;

  const paddedNumeral =
    stepNumber !== undefined ? String(stepNumber).padStart(2, '0') : null;

  return (
    <div
      className="w-full max-w-[640px] mx-auto relative py-2 sm:py-4"
      style={{ perspective: usePlainFade ? undefined : '1200px' }}
    >
      {/* Two tilted ghost panels peeking at the sides like turning pages in a stack */}
      {showGhosts ? (
        <>
          <motion.div
            aria-hidden="true"
            className="ghost-sheet-far pointer-events-none absolute inset-y-4 left-1 right-1 sm:-left-4 sm:-right-4 -z-20 will-change-transform"
            animate={
              prefersReducedMotion
                ? { rotate: -2, scale: 0.965 }
                : {
                    rotate: leftTilt,
                    x: -ghostShift,
                    y: 4,
                    scale: 0.965,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.48, ease: EASE_EDITORIAL }
            }
          />
          <motion.div
            aria-hidden="true"
            className="ghost-sheet pointer-events-none absolute inset-y-2 left-0.5 right-0.5 sm:-left-2.5 sm:-right-2.5 -z-10 will-change-transform"
            animate={
              prefersReducedMotion
                ? { rotate: 2, scale: 0.98 }
                : {
                    rotate: rightTilt,
                    x: ghostShift,
                    y: 2,
                    scale: 0.982,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.44, ease: EASE_EDITORIAL }
            }
          />
        </>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={stepKey}
          initial={
            usePlainFade
              ? { opacity: 0 }
              : { opacity: 0, y: 20, rotateX: 3.5, scale: 0.99 }
          }
          animate={
            usePlainFade
              ? { opacity: 1 }
              : { opacity: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)' }
          }
          exit={
            usePlainFade
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.96, filter: 'blur(8px)' }
          }
          transition={
            usePlainFade
              ? { duration: isCrisis ? 0.25 : 0.42, ease: 'linear' }
              : { duration: 0.42, ease: EASE_EDITORIAL }
          }
          className={`${calmBorder ? 'glass-panel-calm' : 'glass-panel'} relative w-full overflow-clip will-change-transform`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Huge decorative ghosted step numeral ("01" to "09") cropped at panel edge */}
          {paddedNumeral && showGhosts ? (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-[0.06em] -bottom-[0.16em] font-extrabold leading-[0.82] tracking-[-0.06em] text-black/[0.045] tabular-nums"
              style={{ fontSize: 'min(40vw, 310px)' }}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.52, ease: EASE_EDITORIAL }
              }
            >
              {paddedNumeral}
            </motion.span>
          ) : null}

          <div className="relative z-10 p-6 sm:p-12">{children}</div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
