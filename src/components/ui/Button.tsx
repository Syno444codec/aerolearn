import React from 'react';
import { Loader2 } from 'lucide-react';

export type AeroButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'navy'
  | 'ghost'
  | 'danger';

export type AeroButtonSize = 'sm' | 'md' | 'lg';

export interface AeroButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AeroButtonVariant;
  size?: AeroButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<AeroButtonVariant, string> = {
  primary:
    'bg-[var(--aero-primary)] hover:bg-[var(--aero-primary-hover)] text-[var(--aero-primary-contrast)] border border-transparent shadow-[var(--aero-shadow-sm)]',
  secondary:
    'bg-[var(--aero-surface)] hover:bg-[var(--aero-surface-subtle)] text-[var(--aero-text-primary)] border border-[var(--aero-border)] shadow-[var(--aero-shadow-sm)]',
  accent:
    'bg-[var(--aero-secondary)] hover:bg-[var(--aero-secondary-hover)] text-[var(--aero-secondary-contrast)] border border-transparent shadow-[var(--aero-shadow-sm)]',
  navy:
    'bg-[#0B192C] hover:bg-[#172E4D] dark:bg-[#172E4D] dark:hover:bg-[#1E3A5F] text-white border border-[#1E3352] dark:border-[#355480] shadow-[var(--aero-shadow-sm)]',
  ghost:
    'bg-transparent hover:bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] hover:text-[var(--aero-text-primary)] border border-transparent',
  danger:
    'bg-[var(--aero-error)] hover:opacity-90 text-white border border-transparent shadow-[var(--aero-shadow-sm)]',
};

const SIZE_CLASSES: Record<AeroButtonSize, string> = {
  sm: 'min-h-9 px-3.5 py-1.5 text-xs rounded-[var(--aero-radius-md)] gap-1.5',
  md: 'min-h-10 px-4 py-2 text-xs sm:text-sm rounded-[var(--aero-radius-md)] gap-2',
  lg: 'min-h-11 px-5 py-2.5 text-sm rounded-[var(--aero-radius-lg)] gap-2',
};

export const AeroButton: React.FC<AeroButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 aero-transition aero-focus-ring active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && (
        <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
      )}
    </button>
  );
};

export interface AeroIconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'secondary' | 'ghost' | 'navy';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const ICON_BTN_SIZES: Record<NonNullable<AeroIconButtonProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-[var(--aero-radius-md)]',
  md: 'w-10 h-10 rounded-[var(--aero-radius-md)]',
  lg: 'w-11 h-11 rounded-[var(--aero-radius-lg)]',
};

const ICON_BTN_VARIANTS: Record<NonNullable<AeroIconButtonProps['variant']>, string> = {
  secondary:
    'bg-[var(--aero-surface)] hover:bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] hover:text-[var(--aero-text-primary)] border border-[var(--aero-border)]',
  ghost:
    'bg-transparent hover:bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] hover:text-[var(--aero-text-primary)] border border-transparent',
  navy:
    'bg-[#0B192C] hover:bg-[#172E4D] dark:bg-[#172E4D] dark:hover:bg-[#1E3A5F] text-slate-100 hover:text-white border border-[#1E3352] dark:border-[#355480]',
};

export const AeroIconButton: React.FC<AeroIconButtonProps> = ({
  label,
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center shrink-0 aero-transition aero-focus-ring active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        ICON_BTN_VARIANTS[variant]
      } ${ICON_BTN_SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
