import { clsx } from 'clsx';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';

type Tone = 'solid' | 'line' | 'quiet' | 'danger';
type Size = 'md' | 'lg';

const tones: Record<Tone, string> = {
  solid: 'bg-ink text-room hover:bg-ivory active:scale-[0.98]',
  line: 'border border-[#474747] text-ink hover:border-dust active:scale-[0.98]',
  quiet: 'text-dust hover:text-ink',
  danger: 'border border-fault/50 text-fault hover:border-fault active:scale-[0.98]',
};
const sizes: Record<Size, string> = {
  md: 'h-10 gap-2 px-5 text-sm',
  lg: 'h-13 gap-2.5 px-7 text-base',
};

export function buttonStyle(tone: Tone = 'solid', size: Size = 'md', className?: string) {
  return clsx(
    'inline-flex shrink-0 items-center justify-center rounded-press font-medium whitespace-nowrap transition duration-200',
    'disabled:pointer-events-none disabled:opacity-40',
    tones[tone],
    sizes[size],
    tone === 'quiet' && 'px-2!',
    className,
  );
}

type Props = ComponentProps<'button'> & { tone?: Tone; size?: Size; asChild?: boolean };

export function Button({ tone, size, asChild, className, type, ...props }: Props) {
  const Element = asChild ? Slot.Root : 'button';
  return (
    <Element
      type={asChild ? undefined : (type ?? 'button')}
      className={buttonStyle(tone, size, className)}
      {...props}
    />
  );
}
