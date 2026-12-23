'use client';

import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

/** Marks the open tab, and slides to the next one when it changes. */
export const Underline = ({ id, className }: { id: string; className?: string }) => (
  <motion.span
    layoutId={id}
    aria-hidden
    transition={{ type: 'spring', stiffness: 480, damping: 38 }}
    className={cn('absolute inset-x-0 h-0.5 bg-label', className)}
  />
);
