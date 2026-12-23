'use client';

import { AnimatePresence, motion, type Transition } from 'motion/react';
import { useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { Popover, PopoverContent, PopoverPortal, PopoverTrigger } from '@/components/ui/popover';

/** Width settles before height, which is what makes it pour rather than zoom. */
const wide: Transition = { type: 'spring', stiffness: 420, damping: 34 };
const tall: Transition = { type: 'spring', stiffness: 300, damping: 30, delay: 0.05 };
const POUR = { '--t': tall, '--l': wide, '--r': wide, '--c': tall } as Transition;
const DRAIN = { duration: 0.2, ease: [0.5, 0, 0.75, 0.3] } as Transition;

/** The size of the drop it starts as. */
const DROP = { width: 56, height: 8 };

/**
 * A card that melts out of the button that opened it. Opened, it is square card
 * stock like everything else you read; on the way there it is as round as the
 * button, and its words come into focus as it fills.
 */
export function Fluid({
  label,
  trigger,
  children,
}: {
  label: string;
  trigger: ReactElement;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  /** How far the button's middle is from the card's right edge. */
  const [root, setRoot] = useState(20);
  const right = `${Math.max(0, root - DROP.width / 2)}px`;
  // Both ends are spelled alike, or there would be nothing to move between.
  const drop = {
    '--t': `calc(100% - ${DROP.height}px)`,
    '--l': `calc(100% - ${right} - ${DROP.width}px)`,
    '--r': right,
    '--c': '28px',
  };
  const card = {
    '--t': 'calc(0% - 0px)',
    '--l': 'calc(0% - 0px - 0px)',
    '--r': '0px',
    '--c': '2px',
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild onClick={(event) => setRoot(event.currentTarget.offsetWidth / 2)}>
        {trigger}
      </PopoverTrigger>
      <AnimatePresence>
        {open && (
          <PopoverPortal forceMount>
            <PopoverContent
              forceMount
              side="top"
              align="end"
              sideOffset={30}
              aria-label={label}
              className="drop-shadow-[0_18px_30px_rgb(0_0_0/0.28)]"
            >
              <motion.div
                initial={drop}
                animate={{ ...card, transition: POUR }}
                exit={{ ...drop, transition: DRAIN }}
                style={
                  {
                    clipPath: 'inset(var(--t) var(--r) 0 var(--l) round var(--c))',
                  } as CSSProperties
                }
                className="w-88 max-w-[calc(100vw-1.5rem)] bg-popover text-popover-foreground"
              >
                <motion.div
                  initial={{ opacity: 0, filter: 'blur(10px)', y: 10 }}
                  animate={{
                    opacity: 1,
                    filter: 'blur(0px)',
                    y: 0,
                    transition: { duration: 0.34, delay: 0.1 },
                  }}
                  exit={{ opacity: 0, filter: 'blur(6px)', transition: { duration: 0.12 } }}
                >
                  {children}
                </motion.div>
              </motion.div>
            </PopoverContent>
          </PopoverPortal>
        )}
      </AnimatePresence>
    </Popover>
  );
}
