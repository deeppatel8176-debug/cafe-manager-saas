import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const variants = {
    default: 'bg-[#1A2E05] text-white dark:bg-zinc-50 dark:text-zinc-900',
    secondary: 'bg-[#F1F4EC] text-[#1A2E05] dark:bg-zinc-800 dark:text-zinc-50',
    success: 'bg-[#ECFCCB] text-[#3F6212] border border-[#D9F99D] dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800',
    destructive: 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800',
    outline: 'border border-[#E3E7DF] text-[#1A2E05] dark:border-zinc-700 dark:text-zinc-200',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}

