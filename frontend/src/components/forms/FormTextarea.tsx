import { useId } from "react";

interface FormTextareaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
}

export default function FormTextarea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  required,
  disabled,
  hint,
}: FormTextareaProps) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {hint}
        </p>
      )}
    </div>
  );
}
