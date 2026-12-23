'use client';

import { clsx } from 'clsx';
import { Tooltip } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

type Props = Omit<ComponentProps<'button'>, 'aria-label'> & {
  label: string;
  /** Shown beside the label in the tooltip. */
  keys?: string;
  on?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tip?: boolean;
  children: ReactNode;
};

const sizes = { sm: 'size-8', md: 'size-10', lg: 'size-12' };

export function IconButton({
  label,
  keys,
  on,
  size = 'md',
  tip = true,
  className,
  children,
  ...props
}: Props) {
  const button = (
    <button
      type="button"
      aria-label={label}
      className={clsx(
        'relative inline-grid shrink-0 place-items-center rounded-press transition duration-150 active:scale-90',
        'disabled:pointer-events-none disabled:opacity-35',
        on ? 'text-ivory' : 'text-dust hover:text-ink',
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
  if (!tip) return button;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          sideOffset={6}
          collisionPadding={10}
          className="pop z-80 flex items-center gap-2 rounded-cut bg-ink px-2.5 py-1 text-xs font-medium text-room"
        >
          {label}
          {keys && <kbd className="font-sans text-room/55">{keys}</kbd>}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
