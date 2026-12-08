import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface ThresholdArchesProps {
  opening?: boolean;
  interactive?: boolean;
  className?: string;
}

const ARCH_LAYERS = [
  { inset: '0%', top: '0%', depth: 0.25, bg: 'linear-gradient(180deg, color-mix(in srgb, var(--cx-paper) 80%, transparent) 0%, color-mix(in srgb, var(--cx-paper-2) 60%, transparent) 100%)', spread: 1 },
  { inset: '9%', top: '7%', depth: 0.48, bg: 'linear-gradient(180deg, color-mix(in srgb, var(--cx-paper-2) 82%, transparent) 0%, color-mix(in srgb, var(--cx-paper-3) 62%, transparent) 100%)', spread: 1.2 },
  { inset: '18%', top: '14.5%', depth: 0.72, bg: 'linear-gradient(180deg, color-mix(in srgb, var(--cx-paper-3) 84%, transparent) 0%, color-mix(in srgb, var(--cx-sepia) 22%, transparent) 100%)', spread: 1.45 },
  { inset: '27%', top: '22%', depth: 0.92, bg: 'linear-gradient(180deg, color-mix(in srgb, var(--cx-paper-3) 90%, transparent) 0%, color-mix(in srgb, var(--cx-sepia) 32%, transparent) 100%)', spread: 1.7 },
  { inset: '36%', top: '30%', depth: 1.0, bg: 'linear-gradient(180deg, color-mix(in srgb, var(--cx-paper) 94%, transparent) 0%, color-mix(in srgb, var(--cx-gold-bright) 26%, transparent) 100%)', spread: 2.0 },
] as const;

const MAX_PARALLAX_PX = 14;

export function ThresholdArches({
  opening = false,
  interactive = true,
  className = '',
}: ThresholdArchesProps) {
  const prefersReducedMotion = useReducedMotion();
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (prefersReducedMotion || !interactive || opening) return;
    if (typeof window === 'undefined' || !window.matchMedia) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2 * MAX_PARALLAX_PX;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2 * (MAX_PARALLAX_PX * 0.7);
    };

    const tick = () => {
      if (!document.hidden) {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;

        for (let i = 0; i < ARCH_LAYERS.length; i++) {
          const el = layerRefs.current[i];
          if (!el) continue;
          const depth = ARCH_LAYERS[i].depth;
          el.style.transform = `translate3d(${(currentX * depth).toFixed(2)}px, ${(currentY * depth).toFixed(2)}px, 0)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion, interactive, opening]);

  return (
    <div
      aria-hidden="true"
      className={`relative select-none pointer-events-none ${className}`}
      style={{ perspective: '900px' }}
    >
      <div className={`relative w-full h-full ${!prefersReducedMotion && !opening ? 'arch-breathe' : ''}`}>
        {ARCH_LAYERS.map((layer, index) => {
          const openScale = opening && !prefersReducedMotion ? 1 + 0.16 * layer.spread : 1;
          const openOpacity = opening ? 0 : 1;
          return (
            <div
              key={index}
              ref={(el) => {
                layerRefs.current[index] = el;
              }}
              className="absolute bottom-0 will-change-transform"
              style={{
                left: layer.inset,
                right: layer.inset,
                top: layer.top,
              }}
            >
              <div
                className="w-full h-full rounded-t-[999px]"
                style={{
                  background: layer.bg,
                  border: '1px solid var(--cx-rule)',
                  boxShadow:
                    'inset 0 12px 28px color-mix(in srgb, var(--cx-shadow) 45%, transparent), inset 0 0 0 4px color-mix(in srgb, var(--cx-paper) 35%, transparent), 0 18px 40px -12px var(--cx-shadow)',
                  transform: `scale(${openScale})`,
                  opacity: openOpacity,
                  transition: prefersReducedMotion
                    ? 'opacity 220ms linear'
                    : `transform 460ms cubic-bezier(0.16, 1, 0.3, 1) ${index * 26}ms, opacity 420ms cubic-bezier(0.16, 1, 0.3, 1) ${index * 22}ms`,
                }}
              />
            </div>
          );
        })}

        {/* Subtle luminous threshold glow at the inner doorway floor */}
        <div
          className="absolute left-[38%] right-[38%] bottom-0 h-[36%] rounded-t-[999px]"
          style={{
            background:
              'radial-gradient(ellipse at 50% 85%, color-mix(in srgb, var(--cx-gold-bright) 55%, transparent) 0%, transparent 78%)',
            opacity: opening ? 0 : 0.85,
            transition: 'opacity 360ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>
    </div>
  );
}
