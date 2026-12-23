'use client';

import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'button'>, 'aria-label'> & {
  label: string;
  /** Shown beside the label in the tooltip. */
  keys?: string;
  on?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tip?: boolean;
  children: ReactNode;
};

const sizes = { sm: 'icon-sm', md: 'icon', lg: 'icon-lg' } as const;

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
    <Button
      variant="ghost"
      size={sizes[size]}
      aria-label={label}
      className={cn('relative duration-150 active:scale-90', on && 'text-label', className)}
      {...props}
    >
      {children}
    </Button>
  );
  if (!tip) return button;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>
        {label}
        {keys && <kbd className="font-sans text-room/65">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
