/** Shared v2 art: transparent ink etchings (chalk on night via --cx-art-filter) and the star sky. */

export const PLATES = {
  threshold: { src: '/images/threshold.webp', width: 688, height: 1024 },
  call: { src: '/images/call.webp', width: 688, height: 1024 },
  guide: { src: '/images/guide.webp', width: 688, height: 1024 },
} as const;

export function Plate({ name, className = '' }: { name: keyof typeof PLATES; className?: string }) {
  const plate = PLATES[name];
  return (
    <div className={`bf-plate ${className}`.trim()} aria-hidden="true">
      <img className="cx-art cx-drift" src={plate.src} alt="" width={plate.width} height={plate.height} decoding="async" />
    </div>
  );
}

/** Deterministic star field (same recipe as /discover's welcome sky). */
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) => ((((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) + 1) % 1);
  return { x: r(1) * 100, y: r(2) * 100, s: 0.4 + r(3) * 1.1, o: 0.25 + r(4) * 0.6, t: i % 5 === 0 };
});

export function Sky() {
  return (
    <div className="bf-sky" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.s * 0.12}
            opacity={s.o}
            className={s.t ? 'bf-twinkle' : undefined}
            style={s.t ? { animationDelay: `${(i % 7) * 0.6}s` } : undefined}
          />
        ))}
      </svg>
    </div>
  );
}

export function Arrow() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}
