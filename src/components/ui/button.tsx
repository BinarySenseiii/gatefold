import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap transition duration-200 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'hex text-primary-foreground',
        outline:
          'text-ink underline decoration-[1.5px] underline-offset-6 hover:decoration-[3px] active:translate-y-px',
        ghost: 'text-dust hover:text-ink',
        destructive: 'hex text-room [--hex:var(--fault)]',
        link: 'text-ink underline decoration-[1.5px] underline-offset-4 hover:decoration-[3px]',
        plain: 'shrink justify-start text-left font-normal whitespace-normal',
      },
      size: {
        default: 'h-11 gap-2 px-7 text-base',
        sm: 'h-9 gap-2 px-5 text-sm',
        lg: 'h-13 gap-2.5 px-9 text-lg',
        icon: 'size-11',
        'icon-sm': 'size-9',
        'icon-lg': 'size-12',
        none: '',
      },
    },
    compoundVariants: [
      { variant: ['outline', 'ghost'], size: ['default', 'sm', 'lg'], className: 'px-1.5' },
    ],
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
