'use client';

import { ChevronDown, Minimize2 } from 'lucide-react';
import { motion, useDragControls } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useEffect, type ComponentProps } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { useCurrentTrack } from '@/modules/playback/react';
import { Cover } from '@/ui/cover';
import { IconButton } from '@/ui/icon-button';
import { useWide } from '@/ui/use-media';
import { setUi, useUi } from '../shell/ui-store';
import { NowPlaying } from './now-playing';

const close = () => setUi({ fullPlayer: false });
const come =
  'duration-500 ease-out-soft data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in';

export function FullPlayer() {
  const open = useUi((state) => state.fullPlayer);
  const track = useCurrentTrack();
  const wide = useWide();
  const path = usePathname();

  useEffect(() => close, [path]);

  if (!track) return null;
  const Shape = wide ? Stage : PhoneSheet;
  return (
    <Dialog open={open} onOpenChange={(next: boolean) => setUi({ fullPlayer: next })}>
      <DialogContent
        bare
        asChild
        overlay="hidden"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement).focus();
        }}
      >
        <Shape track={track} />
      </DialogContent>
    </Dialog>
  );
}

const titled = (text: React.ReactNode) => (
  <DialogTitle className="contents font-[inherit] text-[length:inherit]">{text}</DialogTitle>
);

function Stage({ track, className, ...props }: ComponentProps<'div'> & { track: Track }) {
  return (
    <div
      {...props}
      tabIndex={-1}
      className={cn(
        'fixed inset-0 z-50 flex flex-col overflow-hidden bg-room outline-none data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        come,
        className,
      )}
    >
      <div aria-hidden className="absolute inset-[-20%] opacity-14 blur-[90px]">
        <Cover artwork={track.artwork} title="" sizes="150px" className="h-full" />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col pb-20">
        <div className="flex h-20 shrink-0 items-center justify-end px-8">
          <IconButton label="Close player" keys="Esc" onClick={close}>
            <Minimize2 className="size-5" />
          </IconButton>
        </div>
        <NowPlaying track={track} layout="stage" title={titled} />
      </div>
    </div>
  );
}

function PhoneSheet({
  track,
  className,
  ...props
}: ComponentProps<typeof motion.div> & { track: Track }) {
  const drag = useDragControls();
  return (
    <motion.div
      {...props}
      tabIndex={-1}
      drag="y"
      dragListener={false}
      dragControls={drag}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.9 }}
      onDragEnd={(_, info) => (info.offset.y > 130 || info.velocity.y > 600) && close()}
      onPointerDown={(event) =>
        event.pointerType === 'touch' &&
        !(event.target as Element).closest('button, a, [role=slider], section') &&
        drag.start(event)
      }
      className={cn(
        'fixed inset-0 z-50 flex touch-none flex-col overflow-hidden bg-panel px-7 pt-2.5 pb-[max(1rem,var(--safe))] outline-none data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
        come,
        className,
      )}
    >
      <NowPlaying
        track={track}
        layout="sheet"
        title={titled}
        corner={
          <IconButton label="Close player" tip={false} onClick={close} className="absolute! left-3">
            <ChevronDown className="size-6" />
          </IconButton>
        }
      />
    </motion.div>
  );
}
