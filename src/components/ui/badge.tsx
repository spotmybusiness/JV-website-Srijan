import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#0055A0]/20 bg-[#0055A0]/10 text-[#0055A0]',
        navy: 'border-[#12284B]/20 bg-[#12284B] text-white',
        sky: 'border-[#8CC1E9] bg-[#8CC1E9]/25 text-[#12284B]',
        clouds: 'border-[#438BC4]/30 bg-[#FFF8E7] text-[#12284B]',
        urgent: 'border-red-300 bg-red-50 text-red-900',
        success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
        outline: 'border-[#438BC4]/40 bg-transparent text-[#12284B]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
