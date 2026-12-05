import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', children, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3F6212]/40 disabled:opacity-50 disabled:pointer-events-none rounded-lg select-none';

    const variants = {
      default: 'bg-[#1A2E05] text-white hover:bg-[#2a450b] dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200',
      primary: 'bg-[#3F6212] text-white hover:bg-[#365314] active:scale-[0.98]',
      secondary: 'bg-[#ECFCCB] text-[#3F6212] hover:bg-[#D9F99D] dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700',
      outline: 'border border-[#E3E7DF] bg-white hover:bg-[#F7F8F5] text-[#1A2E05] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800',
      ghost: 'hover:bg-[#F1F4EC] dark:hover:bg-zinc-800 text-[#4D5547] hover:text-[#1A2E05] dark:text-zinc-300',
      destructive: 'bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.98]',
      success: 'bg-[#3F6212] text-white hover:bg-[#365314] active:scale-[0.98]',
    };

    const sizes = {
      sm: 'h-8 px-3 text-xs gap-1.5',
      md: 'h-10 px-4 text-sm gap-2',
      lg: 'h-12 px-6 text-base gap-2.5',
      icon: 'h-10 w-10 p-0',
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';

