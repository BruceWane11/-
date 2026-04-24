import * as React from 'react';
import { cn } from '../../utils/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const base =
  'inline-flex items-center justify-center gap-2 select-none rounded-xl font-medium transition-all ' +
  'disabled:opacity-40 disabled:cursor-not-allowed ' +
  'active:scale-[0.98]';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-dark-amber text-black hover:bg-dark-amber-hover shadow-[0_10px_25px_rgba(255,159,10,0.18)]',
  secondary: 'bg-dark-surface text-dark-text hover:bg-dark-hover border border-dark-border',
  outline: 'bg-transparent text-dark-text hover:bg-black/4 border border-dark-border',
  ghost: 'bg-transparent text-dark-secondary hover:text-dark-text hover:bg-black/4',
  danger: 'bg-red-500/12 text-red-300 hover:bg-red-500/18 border border-red-500/25',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

export default function Button({
  className,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  );
}
