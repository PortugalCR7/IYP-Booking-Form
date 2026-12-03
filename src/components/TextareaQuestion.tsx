import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { type TextareaQuestionConfig } from '../config/applicationConfig.ts';
import { EditorialHeading } from './EditorialHeading.tsx';

interface TextareaQuestionProps {
  question: TextareaQuestionConfig;
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
}

export function TextareaQuestion({
  question,
  value,
  onChange,
  onSubmit,
}: TextareaQuestionProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [submittingShimmer, setSubmittingShimmer] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [question.id]);

  const isValid = value.length <= question.maxLength;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || submittingShimmer) return;

    if (prefersReducedMotion) {
      onSubmit();
      return;
    }

    setSubmittingShimmer(true);
    timerRef.current = setTimeout(() => {
      onSubmit();
    }, 420);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="pt-4">
      <EditorialHeading
        headingRef={headingRef}
        text={question.heading}
        className="editorial-heading mb-8"
      />

      <div className="floating-field">
        <label htmlFor={question.id} className="sr-only">
          {question.heading}
        </label>
        <textarea
          id={question.id}
          name={question.id}
          rows={4}
          maxLength={question.maxLength}
          placeholder={question.placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, question.maxLength))}
          className="floating-textarea"
        />
        <span aria-hidden="true" className="floating-underline" />
      </div>

      <div className="mt-9">
        <button
          type="submit"
          disabled={!isValid || submittingShimmer}
          className="btn-primary w-full sm:w-auto px-10"
        >
          {submittingShimmer ? <span aria-hidden="true" className="btn-shimmer-layer" /> : null}
          <span className="relative z-10">{question.buttonLabel}</span>
        </button>
      </div>
    </form>
  );
}
