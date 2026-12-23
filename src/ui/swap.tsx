'use client';

import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

/** One picture turning into another, for buttons that do the opposite once pressed. */
export function Swap({ shown, children }: { shown: string; children: ReactNode }) {
  return (
    <span className="relative grid place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={shown}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.4 }}
          transition={{ duration: 0.16 }}
          className="grid place-items-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
