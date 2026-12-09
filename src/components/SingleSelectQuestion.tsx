import { useEffect, useRef } from 'react';
import {
  AUTO_ADVANCE_DELAY_MS,
  type SingleChoiceQuestionConfig,
} from '../config/applicationConfig.ts';
import { OptionMark, QuestionHeading } from './QuestionHeading.tsx';

interface SingleSelectQuestionProps {
  question: SingleChoiceQuestionConfig;
  value: string;
  onSelect: (value: string) => void;
  onAdvance: (value: string) => void;
}

export function SingleSelectQuestion({
  question,
  value,
  onSelect,
  onAdvance,
}: SingleSelectQuestionProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const interactionRef = useRef<'pointer' | 'arrow' | 'keyboard_commit' | null>(null);

  useEffect(() => {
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

  const handleLabelPointerDown = () => {
    interactionRef.current = 'pointer';
  };

  const handleLabelClick = (optionValue: string) => {
    if (interactionRef.current === 'pointer' && value === optionValue) {
      onSelect(optionValue);
      scheduleAdvance(optionValue);
    }
  };

  const isCompact = question.options.every((opt) => !opt.description && opt.label.length <= 32);

  return (
    <div className="bf-question">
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
        <div className="bf-options" data-compact={isCompact} data-has-selection={value !== ''}>
          {question.options.map((option) => {
            const isSelected = value === option.value;
            const inputId = `${question.id}-${option.value}`;
            return (
              <label
                key={option.value}
                htmlFor={inputId}
                data-selected={isSelected}
                onPointerDown={handleLabelPointerDown}
                onClick={() => handleLabelClick(option.value)}
                className="bf-option"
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
                <OptionMark selected={isSelected} />
                <span className="bf-option-text">
                  <span className="bf-option-label">{option.label}</span>
                  {option.description ? <span className="bf-option-desc">{option.description}</span> : null}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
