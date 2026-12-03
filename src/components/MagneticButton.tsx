import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  maxPull?: number;
}

export function MagneticButton({
  children,
  maxPull = 8,
  className = '',
  onPointerMove,
  onPointerLeave,
  ...rest
}: MagneticButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (prefersReducedMotion || e.pointerType !== 'mouse' || rest.disabled) return;
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const pullX = Math.max(-maxPull, Math.min(maxPull, relX * maxPull));
    const pullY = Math.max(-maxPull, Math.min(maxPull, relY * maxPull));
    el.style.transform = `translate3d(${pullX.toFixed(2)}px, ${(pullY - 2).toFixed(2)}px, 0)`;
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    const el = buttonRef.current;
    if (el) {
      el.style.transform = '';
    }
  };

  return (
    <button
      ref={buttonRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`btn-primary ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
