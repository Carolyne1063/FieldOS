import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react';

export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-medium ${className}`}>
      <span className="h-4 w-4 rounded bg-accent" aria-hidden="true" />
      FieldOS
    </span>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

const BUTTON_STYLES = {
  primary: 'bg-accent text-accent-fg hover:bg-accent-hover',
  success: 'bg-success text-canvas',
  ghost: 'text-muted hover:bg-raised hover:text-fg',
} as const;

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_STYLES;
}) {
  return (
    <button
      {...props}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_STYLES[variant]} ${className}`}
    />
  );
}

export function TextField({
  id,
  label,
  error,
  hint,
  warning,
  invalid,
  trailing,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  warning?: string;
  invalid?: boolean;
  trailing?: ReactNode;
}) {
  const describedBy = error
    ? `${id}-error`
    : warning
      ? `${id}-note`
      : hint
        ? `${id}-hint`
        : undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="field-wrap">
        <input
          id={id}
          {...props}
          aria-invalid={error || invalid ? true : undefined}
          aria-describedby={describedBy}
          className={`h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm placeholder:text-muted aria-invalid:border-danger ${trailing ? 'pr-10' : ''} ${className}`}
        />
        {trailing ? (
          <div className="absolute right-1 top-1/2 -translate-y-1/2">
            {trailing}
          </div>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : warning ? (
        <p id={`${id}-note`} role="status" className="text-sm text-warning">
          {warning}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm text-danger"
    >
      {children}
    </div>
  );
}

export function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div
        role="status"
        aria-label="Loading"
        className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent"
      />
    </div>
  );
}