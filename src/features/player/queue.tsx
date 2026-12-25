'use client';

import { GripVertical, X } from 'lucide-react';
import { AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { useState } from 'react';
import type { Track } from '@/modules/catalog';
import type { QueueItem } from '@/modules/playback';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Button } from '@/components/ui/button';
import { count } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Levels } from '../music/levels';

const SHOWN = 60;

export function QueueView() {
  const queue = usePlayback((state) => state.queue);
  const source = usePlayback((state) => state.source);
  const paused = usePlayback((state) => state.status !== 'playing');
  const [dragged, setDragged] = useState<QueueItem[] | null>(null);
  const current = queue.items[queue.cursor];
  const upcoming = queue.items.slice(queue.cursor + 1);
  const shown = dragged ?? upcoming.slice(0, SHOWN);

  if (!current) {
    return (
      <p className="p-6 text-dust">
        Nothing is queued. Play something and the rest of the list will wait here.
      </p>
    );
  }

  function commit(item: QueueItem) {
    const to = dragged?.findIndex((other) => other.uid === item.uid) ?? -1;
    if (to >= 0) getPlayback().moveInQueue(item.uid, queue.cursor + 1 + to);
    setDragged(null);
  }

  return (
    <div className="p-3 @md:p-5">
      <p className="flex h-11 items-center gap-3 px-3 font-medium text-label">
        <span className="min-w-0 flex-1 truncate">{current.track.title}</span>
        <Levels paused={paused} />
      </p>
      <div className="mt-1 flex min-h-9 items-center justify-between gap-3 pl-3">
        <h3 className="min-w-0 truncate text-sm text-dust">
          {upcoming.length
            ? `${count(upcoming.length, 'track')} to come${source ? ` from ${source.label}` : ''}`
            : 'Nothing after this'}
        </h3>
        {upcoming.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => getPlayback().clearQueue()}>
            Clear
          </Button>
        )}
      </div>

      <Reorder.Group axis="y" values={shown} onReorder={setDragged} as="ol">
        <AnimatePresence initial={false}>
          {shown.map((item, index) => (
            <QueueRow
              key={item.uid}
              item={item}
              index={queue.cursor + 1 + index}
              last={queue.items.length - 1}
              onDrop={() => commit(item)}
            />
          ))}
        </AnimatePresence>
      </Reorder.Group>
      {upcoming.length > SHOWN && (
        <p className="px-3 pt-3 text-sm text-dust">
          And {upcoming.length - SHOWN} more after these.
        </p>
      )}
    </div>
  );
}

function QueueRow({
  item,
  index,
  last,
  onDrop,
}: {
  item: QueueItem;
  index: number;
  last: number;
  onDrop: () => void;
}) {
  const controls = useDragControls();
  const { track, uid } = item;
  const dj = usePlayback((state) => state.settings.dj);
  const move = (to: number) => getPlayback().moveInQueue(uid, to);
  return (
    <Reorder.Item
      value={item}
      as="li"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      whileDrag={{ backgroundColor: 'var(--lift)', zIndex: 2 }}
      className="group relative flex h-13 items-center rounded-md pr-1 pl-3 hover:bg-ink/6"
    >
      <Button
        variant="plain"
        size="none"
        onClick={() => getPlayback().jumpTo(uid)}
        aria-label={`Play ${track.title} by ${track.artist.name} now`}
        className="block! min-w-0 flex-1"
      >
        <span className="block truncate leading-tight">{track.title}</span>
        <span className="block truncate text-sm text-dust">
          {(dj && musical(track)) || track.artist.name}
        </span>
      </Button>
      <IconButton
        label={`Remove ${track.title}`}
        tip={false}
        size="sm"
        onClick={() => getPlayback().removeFromQueue(uid)}
        className="hidden group-focus-within:inline-flex group-hover:inline-flex [@media(hover:none)]:inline-flex"
      >
        <X className="size-4" />
      </IconButton>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Move ${track.title}. Drag, or press the up and down arrow keys.`}
        onPointerDown={(event) => controls.start(event)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          event.stopPropagation();
          const to = index + (event.key === 'ArrowUp' ? -1 : 1);
          if (to >= playingAt() + 1 && to <= last) move(to);
        }}
        className="cursor-grab touch-none group-focus-within:opacity-100 group-hover:opacity-100 active:cursor-grabbing sm:opacity-0 [@media(hover:none)]:opacity-100"
      >
        <GripVertical className="size-4" />
      </Button>
    </Reorder.Item>
  );
}

const musical = ({ bpm, key }: Track) =>
  [bpm ? `${Math.round(bpm)} BPM` : '', key ?? ''].filter(Boolean).join(', ');

const playingAt = () => getPlayback().state.getState().queue.cursor;
