import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertCircle } from 'lucide-react';

interface BaseFieldProps {
  label: string;
  hint?: string;
  error?: string | null;
  hideLabel?: boolean;
}

const FIELD_SURFACE_CLASS =
  'w-full border bg-[var(--field-bg)] px-4 text-base text-ink shadow-soft placeholder:text-ink-muted transition-[border-color,background-color] duration-[var(--transition-duration)] ease-[var(--transition-easing)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]';

function FieldChrome({
  id,
  label,
  hideLabel,
  required,
  hint,
  error,
  hintId,
  errorId,
  children,
}: {
  id: string;
  label: string;
  hideLabel?: boolean;
  required?: boolean;
  hint?: string;
  error?: string | null;
  hintId: string;
  errorId: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className={hideLabel ? 'sr-only' : 'flex items-center gap-1'}>
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-ink"
        >
          {label}
        </label>
        {required && !hideLabel && (
          <span className="text-danger text-sm font-semibold" aria-hidden="true">
            *
          </span>
        )}
      </div>
      {children}
      {hint && !error && (
        <p id={hintId} className="typo-body-small text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger">
          <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export type TextFieldProps = BaseFieldProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
    id?: string;
  };

export function TextField({
  id: providedId,
  label,
  hint,
  error,
  hideLabel = false,
  required,
  className = '',
  ...rest
}: TextFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <FieldChrome
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <input
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          FIELD_SURFACE_CLASS,
          'min-h-[var(--field-height)] rounded-[var(--field-radius)] py-2',
          error ? 'border-danger' : 'border-[var(--field-border)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
    </FieldChrome>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export type SelectFieldProps = BaseFieldProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> & {
    id?: string;
    options: readonly SelectOption[];
  };

export function SelectField({
  id: providedId,
  label,
  hint,
  error,
  hideLabel = false,
  required,
  options,
  className = '',
  ...rest
}: SelectFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <FieldChrome
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <select
        id={id}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          FIELD_SURFACE_CLASS,
          'min-h-[var(--field-height)] rounded-[var(--field-radius)] py-2',
          error ? 'border-danger' : 'border-[var(--field-border)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldChrome>
  );
}

export type TextareaFieldProps = BaseFieldProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> & {
    id?: string;
  };

export function TextareaField({
  id: providedId,
  label,
  hint,
  error,
  hideLabel = false,
  required,
  rows = 3,
  className = '',
  ...rest
}: TextareaFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <FieldChrome
      id={id}
      label={label}
      hideLabel={hideLabel}
      required={required}
      hint={hint}
      error={error}
      hintId={hintId}
      errorId={errorId}
    >
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={[
          FIELD_SURFACE_CLASS,
          'rounded-[16px] py-2.5',
          error ? 'border-danger' : 'border-[var(--field-border)]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
    </FieldChrome>
  );
}

export interface CheckboxFieldProps {
  id?: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
}

export function CheckboxField({
  id: providedId,
  label,
  checked,
  onChange,
  disabled = false,
  required = false,
}: CheckboxFieldProps) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  return (
    <label
      htmlFor={id}
      className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 text-sm text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-200"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        required={required}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 rounded-sm border border-border accent-[var(--brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      />
      <span>{label}</span>
    </label>
  );
}
