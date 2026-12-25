import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap transition duration-250 ease-out-soft active:scale-96 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-ink text-room hover:bg-ink/88',
        outline: 'bg-lift text-ink hover:bg-track aria-pressed:text-label',
        ghost: 'text-dust hover:bg-ink/6 hover:text-ink',
        destructive: 'bg-fault text-room hover:bg-fault/88',
        link: 'rounded-sm text-ink underline underline-offset-4 hover:text-label active:scale-100',
        plain:
          'shrink justify-start rounded-[inherit] text-left font-normal whitespace-normal active:scale-100',
      },
      size: {
        default: 'h-11 gap-2 px-5 text-base',
        sm: 'h-9 gap-2 px-4 text-sm',
        lg: 'h-12 gap-2.5 px-6 text-base',
        icon: 'size-11',
        'icon-sm': 'size-9',
        'icon-lg': 'size-12',
        none: '',
      },
    },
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
