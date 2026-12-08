import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  AUTO_ADVANCE_DELAY_MS,
  type SingleChoiceQuestionConfig,
} from '../config/applicationConfig.ts';
import { AnimatedCheck } from './AnimatedCheck.tsx';
import { EditorialHeading } from './EditorialHeading.tsx';

interface SingleSelectQuestionProps {
  question: SingleChoiceQuestionConfig;
  value: string;
  onSelect: (value: string) => void;
  onAdvance: (value: string) => void;
}

interface RippleState {
  optionValue: string;
  x: number;
  y: number;
  id: number;
}

export function SingleSelectQuestion({
  question,
  value,
  onSelect,
  onAdvance,
}: SingleSelectQuestionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactionRef = useRef<'pointer' | 'arrow' | 'keyboard_commit' | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [ripple, setRipple] = useState<RippleState | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [question.id]);

  const cancelPendingAdvance = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const scheduleAdvance = (selectedValue: string) => {
    cancelPendingAdvance();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onAdvance(selectedValue);
    }, AUTO_ADVANCE_DELAY_MS);
  };

  const handleChange = (optionValue: string) => {
    onSelect(optionValue);
    if (interactionRef.current === 'arrow') {
      cancelPendingAdvance();
      return;
    }
    scheduleAdvance(optionValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, optionValue: string) => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      interactionRef.current = 'arrow';
      cancelPendingAdvance();
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      interactionRef.current = 'keyboard_commit';
      if (e.key === 'Enter') {
        e.preventDefault();
      }
      if (value === optionValue) {
        if (e.key === ' ') {
          e.preventDefault();
        }
        onSelect(optionValue);
        scheduleAdvance(optionValue);
      } else if (e.key === 'Enter') {
        onSelect(optionValue);
        scheduleAdvance(optionValue);
      }
    }
  };

  const handleLabelPointerDown = (
    e: React.PointerEvent<HTMLLabelElement>,
    optionValue: string
  ) => {
    interactionRef.current = 'pointer';
    if (!prefersReducedMotion) {
      const rect = e.currentTarget.getBoundingClientRect();
      setRipple({
        optionValue,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        id: Date.now(),
      });
    }
  };

  const handleLabelClick = (optionValue: string) => {
    if (interactionRef.current === 'pointer' && value === optionValue) {
      onSelect(optionValue);
      scheduleAdvance(optionValue);
    }
  };

  const useTwoColumnDesktop = question.options.every(
    (opt) => !opt.description && opt.label.length <= 32
  );

  return (
    <div className="pt-4">
      <EditorialHeading headingRef={headingRef} text={question.heading} />

      {question.sub ? <p className="editorial-body mb-7">{question.sub}</p> : null}

      {question.helper ? <p className="editorial-helper mb-7">{question.helper}</p> : null}

      {!question.sub && !question.helper ? <div className="h-4" aria-hidden="true" /> : null}

      <fieldset className="border-0 p-0 m-0">
        <legend className="sr-only">{question.heading}</legend>
        <div
          className={
            useTwoColumnDesktop
              ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
              : 'grid grid-cols-1 gap-3'
          }
        >
          {question.options.map((option) => {
            const isSelected = value === option.value;
            const inputId = `${question.id}-${option.value}`;
            const activeRipple =
              ripple && ripple.optionValue === option.value ? ripple : null;

            return (
              <label
                key={option.value}
                htmlFor={inputId}
                data-selected={isSelected ? 'true' : 'false'}
                onPointerDown={(e) => handleLabelPointerDown(e, option.value)}
                onClick={() => handleLabelClick(option.value)}
                className="option-surface flex items-start justify-between gap-4 w-full min-h-[56px] px-4 py-4 cursor-pointer"
              >
                <input
                  id={inputId}
                  type="radio"
                  name={question.id}
                  value={option.value}
                  checked={isSelected}
                  onChange={() => handleChange(option.value)}
                  onKeyDown={(e) => handleKeyDown(e, option.value)}
                  className="sr-only"
                />

                {activeRipple ? (
                  <span
                    key={activeRipple.id}
                    aria-hidden="true"
                    className="tap-ripple"
                    style={{ left: activeRipple.x, top: activeRipple.y }}
                  />
                ) : null}

                <span className="relative z-10 flex flex-col gap-1 min-w-0 text-left">
                  <span
                    className={`text-[16px] leading-[1.38] font-medium ${
                      isSelected ? 'text-[var(--primary-fg)]' : 'text-[var(--ink-heading)]'
                    }`}
                  >
                    {option.label}
                  </span>
                  {option.description ? (
                    <span
                      className={`text-[14px] leading-[1.48] ${
                        isSelected ? 'text-[var(--primary-fg-soft)]' : 'text-[var(--ink-body)]'
                      }`}
                    >
                      {option.description}
                    </span>
                  ) : null}
                </span>

                <span
                  aria-hidden="true"
                  className={`relative z-10 mt-0.5 w-5 h-5 rounded-full shrink-0 flex items-center justify-center transition-colors duration-200 ${
                    isSelected
                      ? 'bg-[var(--primary-fg)] text-[var(--ink-heading)]'
                      : 'border border-[var(--line)] bg-transparent'
                  }`}
                >
                  {isSelected ? <AnimatedCheck className="w-3.5 h-3.5" /> : null}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
