import { useEffect, useRef, useState } from 'react';
import {
  UI_COPY,
  type MultiChoiceQuestionConfig,
  type SelectOption,
} from '../config/applicationConfig.ts';
import { Arrow } from './Art.tsx';
import { OptionMark, QuestionHeading } from './QuestionHeading.tsx';

interface MultiSelectQuestionProps {
  question: MultiChoiceQuestionConfig;
  selectedValues: string[];
  otherValue: string;
  onChangeSelection: (nextValues: string[], nextOtherValue: string) => void;
  onChangeOther: (nextOtherValue: string) => void;
  onContinue: () => void;
}

export function MultiSelectQuestion({
  question,
  selectedValues,
  otherValue,
  onChangeSelection,
  onChangeOther,
  onContinue,
}: MultiSelectQuestionProps) {
  const otherInputRef = useRef<HTMLInputElement>(null);
  const [otherTouched, setOtherTouched] = useState(false);

  useEffect(() => {
    setOtherTouched(false);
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
    <form onSubmit={handleSubmit} noValidate className="bf-question">
      <QuestionHeading
        focusKey={question.id}
        stepNumber={question.stepNumber}
        eyebrow={question.counterNote}
        text={question.heading}
        sub={question.sub}
        helper={question.helper}
      />

      <fieldset className="bf-fieldset">
        <legend className="sr-only">{question.heading}</legend>
        <div className="bf-options" data-compact={isChips} data-multi="true">
          {question.options.map((option) => {
            const isSelected = selectedValues.includes(option.value);
            const isAtCap = !isSelected && maxSelections !== undefined && selectedValues.length >= maxSelections;
            const inputId = `${question.id}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={inputId}
                data-selected={isSelected}
                data-disabled={isAtCap}
                className="bf-option"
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
                <OptionMark selected={isSelected} shape="square" />
                <span className="bf-option-text">
                  <span className="bf-option-label">{option.label}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {hasOtherSelected && question.otherField ? (
        <div className="bf-field bf-other">
          <label htmlFor={question.otherField} className="bf-label">
            Something else
          </label>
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
            className="bf-input"
          />
          {showOtherError ? (
            <p id={`${question.otherField}-error`} role="alert" className="bf-error">
              {UI_COPY.validation.otherRequired}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className={isChips ? 'bf-actions bf-actions--sticky' : 'bf-actions'}>
        <button type="submit" disabled={!isValid} className="cx-btn cx-btn--primary bf-btn">
          {question.buttonLabel ?? UI_COPY.continueButton} <Arrow />
        </button>
      </div>
    </form>
  );
}
