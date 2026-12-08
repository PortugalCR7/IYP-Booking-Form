import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  UI_COPY,
  type MultiChoiceQuestionConfig,
  type SelectOption,
} from '../config/applicationConfig.ts';
import { AnimatedCheck } from './AnimatedCheck.tsx';
import { EditorialHeading } from './EditorialHeading.tsx';

interface MultiSelectQuestionProps {
  question: MultiChoiceQuestionConfig;
  selectedValues: string[];
  otherValue: string;
  onChangeSelection: (nextValues: string[], nextOtherValue: string) => void;
  onChangeOther: (nextOtherValue: string) => void;
  onContinue: () => void;
}

interface RippleState {
  optionValue: string;
  x: number;
  y: number;
  id: number;
}

export function MultiSelectQuestion({
  question,
  selectedValues,
  otherValue,
  onChangeSelection,
  onChangeOther,
  onContinue,
}: MultiSelectQuestionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const otherInputRef = useRef<HTMLInputElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [otherTouched, setOtherTouched] = useState(false);
  const [ripple, setRipple] = useState<RippleState | null>(null);

  useEffect(() => {
    setOtherTouched(false);
    headingRef.current?.focus();
  }, [question.id]);

  const hasOtherSelected = selectedValues.includes('other');
  const maxSelections = question.maxSelections;
  const maxOtherLength = question.otherMaxLength ?? 100;

  const isOtherValid =
    !hasOtherSelected || (otherValue.trim().length > 0 && otherValue.length <= maxOtherLength);
  const isValid =
    selectedValues.length >= 1 &&
    (maxSelections === undefined || selectedValues.length <= maxSelections) &&
    isOtherValid;

  const showOtherError = hasOtherSelected && otherTouched && otherValue.trim().length === 0;

  const triggerRipple = (e: React.PointerEvent<HTMLLabelElement>, optionValue: string) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setRipple({
      optionValue,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      id: Date.now(),
    });
  };

  const handleToggle = (option: SelectOption) => {
    const isCurrentlySelected = selectedValues.includes(option.value);

    if (isCurrentlySelected) {
      const next = selectedValues.filter((v) => v !== option.value);
      const nextOther = option.value === 'other' ? '' : otherValue;
      if (option.value === 'other') {
        setOtherTouched(false);
      }
      onChangeSelection(next, nextOther);
      return;
    }

    if (option.exclusive) {
      setOtherTouched(false);
      onChangeSelection([option.value], '');
      return;
    }

    const exclusiveValues = new Set(
      question.options.filter((o) => o.exclusive).map((o) => o.value)
    );
    const filtered = selectedValues.filter((v) => !exclusiveValues.has(v));

    if (maxSelections !== undefined && filtered.length >= maxSelections) {
      return;
    }

    const next = [...filtered, option.value];
    onChangeSelection(next, otherValue);

    if (option.value === 'other') {
      setTimeout(() => {
        otherInputRef.current?.focus();
      }, 40);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasOtherSelected && otherValue.trim().length === 0) {
      setOtherTouched(true);
      otherInputRef.current?.focus();
      return;
    }
    if (!isValid) return;
    onContinue();
  };

  const isChips = question.layout === 'chips';

  return (
    <form onSubmit={handleSubmit} noValidate className="pt-4">
      <EditorialHeading headingRef={headingRef} text={question.heading} />

      {question.helper ? (
        <p className="editorial-helper mb-7">{question.helper}</p>
      ) : (
        <div className="h-4" aria-hidden="true" />
      )}

      <fieldset className="border-0 p-0 m-0">
        <legend className="sr-only">{question.heading}</legend>

        {isChips ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {question.options.map((option) => {
              const isSelected = selectedValues.includes(option.value);
              const inputId = `${question.id}-${option.value}`;
              const activeRipple =
                ripple && ripple.optionValue === option.value ? ripple : null;
              return (
                <label
                  key={option.value}
                  htmlFor={inputId}
                  data-selected={isSelected ? 'true' : 'false'}
                  onPointerDown={(e) => triggerRipple(e, option.value)}
                  className="option-surface flex items-center justify-between gap-3 w-full min-h-[52px] px-4 py-3 text-[15px] leading-snug cursor-pointer"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    name={question.id}
                    value={option.value}
                    checked={isSelected}
                    onChange={() => handleToggle(option)}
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
                  <span
                    className={`relative z-10 font-medium text-left ${
                      isSelected ? 'text-[var(--primary-fg)]' : 'text-[var(--ink-heading)]'
                    }`}
                  >
                    {option.label}
                  </span>
                  {isSelected ? (
                    <AnimatedCheck className="relative z-10 w-4 h-4 text-[var(--primary-fg)] shrink-0" />
                  ) : null}
                </label>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {question.options.map((option) => {
              const isSelected = selectedValues.includes(option.value);
              const isAtCap =
                !isSelected &&
                maxSelections !== undefined &&
                selectedValues.length >= maxSelections;
              const inputId = `${question.id}-${option.value}`;
              const activeRipple =
                ripple && ripple.optionValue === option.value ? ripple : null;
              return (
                <label
                  key={option.value}
                  htmlFor={inputId}
                  data-selected={isSelected ? 'true' : 'false'}
                  data-disabled={isAtCap ? 'true' : 'false'}
                  onPointerDown={(e) => {
                    if (!isAtCap) triggerRipple(e, option.value);
                  }}
                  className="option-surface flex items-center justify-between gap-4 w-full min-h-[56px] px-4 py-4 cursor-pointer"
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    name={question.id}
                    value={option.value}
                    checked={isSelected}
                    disabled={isAtCap}
                    onChange={() => handleToggle(option)}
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

                  <span
                    className={`relative z-10 text-[16px] leading-[1.4] font-medium text-left ${
                      isSelected ? 'text-[var(--primary-fg)]' : 'text-[var(--ink-heading)]'
                    }`}
                  >
                    {option.label}
                  </span>

                  <span
                    aria-hidden="true"
                    className={`relative z-10 w-5 h-5 rounded-none shrink-0 flex items-center justify-center transition-colors duration-200 ${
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
        )}
      </fieldset>

      {hasOtherSelected && question.otherField ? (
        <div className="mt-6">
          <div className="floating-field" data-raised={otherValue.length > 0 ? 'true' : 'false'}>
            <input
              ref={otherInputRef}
              id={question.otherField}
              name={question.otherField}
              type="text"
              value={otherValue}
              maxLength={maxOtherLength}
              required
              aria-invalid={showOtherError}
              aria-describedby={showOtherError ? `${question.otherField}-error` : undefined}
              onChange={(e) => onChangeOther(e.target.value.slice(0, maxOtherLength))}
              onBlur={() => setOtherTouched(true)}
              className="floating-input"
            />
            <label htmlFor={question.otherField} className="floating-label">
              Something else
            </label>
            <span aria-hidden="true" className="floating-underline" />
          </div>
          {showOtherError ? (
            <p
              id={`${question.otherField}-error`}
              role="alert"
              className="mt-2 text-sm font-medium text-[var(--form-error)]"
            >
              {UI_COPY.validation.otherRequired}
            </p>
          ) : null}
        </div>
      ) : null}

      <div
        className={
          isChips
            ? 'sticky bottom-0 z-20 mt-8 -mx-6 sm:-mx-12 -mb-6 sm:-mb-12 px-6 sm:px-12 py-4 bg-[var(--sticky-bg)] backdrop-blur-md border-t border-[var(--cx-rule)]'
            : 'mt-8'
        }
      >
        <button type="submit" disabled={!isValid} className="btn-primary w-full sm:w-auto px-9">
          {question.buttonLabel ?? UI_COPY.continueButton}
        </button>
      </div>
    </form>
  );
}
