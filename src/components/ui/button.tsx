import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all focus-ring disabled:pointer-events-none disabled:opacity-50 select-none',
  {
    variants: {
      variant: {
        default: 'bg-sky-500 text-slate-950 hover:bg-sky-400 shadow-glow-sm',
        secondary: 'bg-slate-800/80 text-slate-100 border border-sky-400/20 hover:bg-slate-700/80 hover:border-sky-400/40',
        ghost: 'text-slate-300 hover:bg-sky-500/10 hover:text-sky-200',
        outline: 'border border-sky-400/30 bg-transparent text-sky-200 hover:bg-sky-500/10 hover:border-sky-400/50',
        danger: 'bg-rose-500/20 text-rose-200 border border-rose-500/30 hover:bg-rose-500/30',
        cyber: 'bg-gradient-to-r from-sky-500/90 to-indigo-500/90 text-white hover:from-sky-400 hover:to-indigo-400 shadow-glow',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';
