import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-10 w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 py-2 text-sm text-[#12284B] placeholder:text-[#12284B]/45 focus-visible:border-[#0055A0] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0055A0] disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[96px] w-full rounded-lg border border-[#438BC4]/40 bg-white px-3 py-2 text-sm text-[#12284B] placeholder:text-[#12284B]/45 focus-visible:border-[#0055A0] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0055A0] disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('text-sm font-semibold leading-none text-[#12284B]', className)}
      {...props}
    />
  );
}
