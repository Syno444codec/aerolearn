import React from 'react';

export interface AeroFieldWrapperProps {
  id?: string;
  label?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const AeroFieldLabel: React.FC<{
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
}> = ({ htmlFor, required, children }) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-semibold text-[var(--aero-text-secondary)] mb-1.5"
  >
    {children}
    {required && (
      <span className="text-[var(--aero-error)] ml-0.5" aria-hidden="true">
        *
      </span>
    )}
  </label>
);

const BASE_CONTROL_CLASSES =
  'w-full min-h-10 px-3 py-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-sm text-[var(--aero-text-primary)] placeholder:text-[var(--aero-text-muted)] aero-transition aero-focus-ring disabled:opacity-60 disabled:cursor-not-allowed';

export interface AeroInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  unit?: string;
}

export const AeroInput: React.FC<AeroInputProps> = ({
  id,
  label,
  helperText,
  error,
  required,
  leftIcon,
  unit,
  className = '',
  ...props
}) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={className}>
      {label && (
        <AeroFieldLabel htmlFor={fieldId} required={required}>
          {label}
        </AeroFieldLabel>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="absolute left-3 text-[var(--aero-text-muted)] pointer-events-none inline-flex"
          >
            {leftIcon}
          </span>
        )}
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          className={`${BASE_CONTROL_CLASSES} ${leftIcon ? 'pl-9' : ''} ${
            unit ? 'pr-16 font-mono tabular-nums' : ''
          } ${
            error
              ? 'border-[var(--aero-error)]'
              : 'hover:border-[var(--aero-border-strong)] focus:border-[var(--aero-secondary)]'
          }`}
          {...props}
        />
        {unit && (
          <span className="absolute right-3 text-xs font-mono text-[var(--aero-text-muted)] pointer-events-none select-none">
            {unit}
          </span>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-[var(--aero-error-text)]">{error}</p>
      ) : (
        helperText && (
          <p className="mt-1.5 text-xs text-[var(--aero-text-muted)]">{helperText}</p>
        )
      )}
    </div>
  );
};

export interface AeroSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const AeroSelect: React.FC<AeroSelectProps> = ({
  id,
  label,
  helperText,
  error,
  required,
  className = '',
  children,
  ...props
}) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={className}>
      {label && (
        <AeroFieldLabel htmlFor={fieldId} required={required}>
          {label}
        </AeroFieldLabel>
      )}
      <select
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        className={`${BASE_CONTROL_CLASSES} ${
          error
            ? 'border-[var(--aero-error)]'
            : 'hover:border-[var(--aero-border-strong)] focus:border-[var(--aero-secondary)]'
        }`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p className="mt-1.5 text-xs text-[var(--aero-error-text)]">{error}</p>
      ) : (
        helperText && (
          <p className="mt-1.5 text-xs text-[var(--aero-text-muted)]">{helperText}</p>
        )
      )}
    </div>
  );
};

export interface AeroTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export const AeroTextarea: React.FC<AeroTextareaProps> = ({
  id,
  label,
  helperText,
  error,
  required,
  className = '',
  rows = 3,
  ...props
}) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={className}>
      {label && (
        <AeroFieldLabel htmlFor={fieldId} required={required}>
          {label}
        </AeroFieldLabel>
      )}
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        className={`${BASE_CONTROL_CLASSES} min-h-[88px] resize-y ${
          error
            ? 'border-[var(--aero-error)]'
            : 'hover:border-[var(--aero-border-strong)] focus:border-[var(--aero-secondary)]'
        }`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-xs text-[var(--aero-error-text)]">{error}</p>
      ) : (
        helperText && (
          <p className="mt-1.5 text-xs text-[var(--aero-text-muted)]">{helperText}</p>
        )
      )}
    </div>
  );
};
