import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export type BackdropMode = 'ambient' | 'calm' | 'still';

interface LivingBackdropProps {
  mode?: BackdropMode;
}

const MAX_TRAVEL_PX = 120;

export function LivingBackdrop({ mode = 'ambient' }: LivingBackdropProps) {
  const prefersReducedMotion = useReducedMotion();
  const lightRef = useRef<HTMLDivElement>(null);
  const [isFinePointer, setIsFinePointer] = useState(false);

  // Pause all CSS ambient animations when tab is hidden
  useEffect(() => {
    const syncVisibility = () => {
      if (document.hidden) {
        document.documentElement.classList.add('tab-hidden');
      } else {
        document.documentElement.classList.remove('tab-hidden');
      }
    };
    syncVisibility();
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      document.documentElement.classList.remove('tab-hidden');
    };
  }, []);

  // Detect fine desktop pointer vs touch
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setIsFinePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Eased pointer-following light source (~600ms lag, max 120px travel) on desktop only
  useEffect(() => {
    if (prefersReducedMotion || !isFinePointer || mode === 'still') {
      if (lightRef.current) {
        lightRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
      return;
    }

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let lastTime = performance.now();

    const dampFactor = mode === 'calm' ? 0.35 : 1;

    const onPointerMove = (e: PointerEvent) => {
      const normX = (e.clientX / window.innerWidth - 0.5) * 2;
      const normY = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = Math.max(-MAX_TRAVEL_PX, Math.min(MAX_TRAVEL_PX, normX * MAX_TRAVEL_PX * dampFactor));
      targetY = Math.max(-MAX_TRAVEL_PX, Math.min(MAX_TRAVEL_PX, normY * MAX_TRAVEL_PX * dampFactor));
    };

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.064, (now - lastTime) / 1000);
      lastTime = now;

      // Exponential smoothing with ~600ms lag time constant
      const alpha = 1 - Math.exp(-dt / 0.22);
      currentX += (targetX - currentX) * alpha;
      currentY += (targetY - currentY) * alpha;

      if (lightRef.current) {
        lightRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, isFinePointer, mode]);

  const modeClass =
    mode === 'still' ? 'backdrop-still' : mode === 'calm' ? 'backdrop-calm' : '';

  const useAutonomousLightDrift = !prefersReducedMotion && !isFinePointer && mode !== 'still';

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 pointer-events-none overflow-hidden living-backdrop-base ${modeClass}`}
    >
      {/* Large soft radial light source */}
      <div
        ref={lightRef}
        className={`absolute left-1/2 top-[34%] -ml-[42vmax] -mt-[42vmax] w-[84vmax] h-[84vmax] rounded-full will-change-transform ${
          useAutonomousLightDrift ? 'light-drift-idle' : ''
        }`}
        style={{
          background:
            'radial-gradient(circle at center, rgba(255,255,255,0.92) 0%, rgba(247,247,249,0.52) 42%, rgba(220,220,222,0) 72%)',
        }}
      />

      {/* 3 big out-of-focus gray orbs (80px blur, GPU-composited slow transform loops) */}
      <div
        className="orb-drift-a absolute -top-[14vmax] -left-[10vmax] w-[48vmax] h-[48vmax] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(164,164,170,0.34) 0%, rgba(164,164,170,0) 72%)',
          filter: 'blur(80px)',
        }}
      />

      <div
        className="orb-drift-b absolute top-[28%] -right-[12vmax] w-[52vmax] h-[52vmax] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(138,138,144,0.28) 0%, rgba(138,138,144,0) 70%)',
          filter: 'blur(80px)',
        }}
      />

      <div
        className="orb-drift-c absolute -bottom-[18vmax] left-[18%] w-[46vmax] h-[46vmax] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.78) 0%, rgba(228,228,232,0) 70%)',
          filter: 'blur(80px)',
        }}
      />

      {/* Static SVG feTurbulence fine film-grain overlay (5% opacity, multiply, never animated) */}
      <svg
        className="fixed inset-0 w-full h-full opacity-[0.05] mix-blend-multiply"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="threshold-film-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#threshold-film-grain)" />
      </svg>
    </div>
  );
}
