import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors', {
  variants: {
    variant: {
      default: 'border-primary/25 bg-primary/10 text-primary',
      secondary: 'border-border bg-secondary/60 text-secondary-foreground',
      outline: 'border-border text-muted-foreground',
      success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400',
      warning: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
      danger: 'border-rose-500/25 bg-rose-500/10 text-rose-400',
      violet: 'border-violet-500/25 bg-violet-500/10 text-violet-400',
      glass: 'border-white/20 bg-white/10 text-white backdrop-blur-xl',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
