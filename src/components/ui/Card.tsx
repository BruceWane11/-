import * as React from 'react';
import { cn } from '../../utils/cn';

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  elevated?: boolean;
};

export default function Card({ className, elevated = true, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-dark-border bg-dark-card',
        elevated && 'shadow-[0_18px_50px_rgba(0,0,0,0.10)]',
        className,
      )}
      {...props}
    />
  );
}
