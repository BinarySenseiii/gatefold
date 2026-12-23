import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-press font-medium whitespace-nowrap transition duration-200 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-label active:scale-[0.98]',
        outline: 'border border-edge text-ink hover:border-dust active:scale-[0.98]',
        ghost: 'text-dust hover:text-ink',
        destructive:
          'border border-destructive/50 text-destructive hover:border-destructive active:scale-[0.98]',
        link: 'text-ink underline decoration-dust underline-offset-3 hover:decoration-label',
        /** A button's manners and none of its looks, for rows and pictures you can press. */
        plain: 'shrink justify-start rounded-cut text-left font-normal whitespace-normal',
      },
      size: {
        default: 'h-10 gap-2 px-5 text-sm',
        sm: 'h-8 gap-2 px-4 text-sm',
        lg: 'h-13 gap-2.5 px-7 text-base',
        icon: 'size-10',
        'icon-sm': 'size-8',
        'icon-lg': 'size-12',
        none: '',
      },
    },
    compoundVariants: [{ variant: 'ghost', size: ['default', 'sm'], className: 'px-2' }],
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
