import { type TextareaQuestionConfig } from '../config/applicationConfig.ts';
import { Arrow } from './Art.tsx';
import { QuestionHeading } from './QuestionHeading.tsx';

interface TextareaQuestionProps {
  question: TextareaQuestionConfig;
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
}

export function TextareaQuestion({ question, value, onChange, onSubmit }: TextareaQuestionProps) {
  const isValid = value.length <= question.maxLength;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="bf-question">
      <QuestionHeading
        focusKey={question.id}
        stepNumber={question.stepNumber}
        eyebrow={question.counterNote}
        text={question.heading}
      />

      <div className="bf-field">
        <label htmlFor={question.id} className="sr-only">
          {question.heading}
        </label>
        <textarea
          id={question.id}
          name={question.id}
          rows={5}
          maxLength={question.maxLength}
          placeholder={question.placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, question.maxLength))}
          className="bf-textarea"
        />
        <span className="bf-muted bf-count" aria-live="polite">
          {value.length > question.maxLength * 0.8 ? `${value.length} / ${question.maxLength}` : ''}
        </span>
      </div>

      <div className="bf-actions">
        <button type="submit" disabled={!isValid} className="cx-btn cx-btn--primary bf-btn">
          {question.buttonLabel} <Arrow />
        </button>
      </div>
    </form>
  );
}
