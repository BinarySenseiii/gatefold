'use client';

import { GripVertical, X } from 'lucide-react';
import { Reorder, useDragControls } from 'motion/react';
import { useState } from 'react';
import type { QueueItem } from '@/modules/playback';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Button } from '@/ui/button';
import { Cover } from '@/ui/cover';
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
      <p className="px-5 py-3 text-dust">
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
    <div className="px-3 pb-8">
      <div className="flex items-center gap-3 rounded-cut bg-ink/6 p-2">
        <Cover
          artwork={current.track.artwork}
          title={current.track.title}
          sizes="48px"
          className="w-12! rounded-cut"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-ivory">{current.track.title}</p>
          <p className="truncate text-sm text-dust">{current.track.artist.name}</p>
        </div>
        <Levels paused={paused} className="mr-2" />
      </div>

      <div className="mt-6 mb-2 flex items-baseline justify-between px-2">
        <h3 className="text-sm text-dust">
          {upcoming.length
            ? `${count(upcoming.length, 'track')} to come${source ? ` from ${source.label}` : ''}`
            : 'Nothing after this'}
        </h3>
        {upcoming.length > 0 && (
          <Button tone="quiet" className="h-8!" onClick={() => getPlayback().clearQueue()}>
            Clear
          </Button>
        )}
      </div>

      <Reorder.Group axis="y" values={shown} onReorder={setDragged} as="ol">
        {shown.map((item, index) => (
          <QueueRow
            key={item.uid}
            item={item}
            index={queue.cursor + 1 + index}
            last={queue.items.length - 1}
            onDrop={() => commit(item)}
          />
        ))}
      </Reorder.Group>
      {upcoming.length > SHOWN && (
        <p className="px-2 pt-3 text-sm text-dust">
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
  const move = (to: number) => getPlayback().moveInQueue(uid, to);
  return (
    <Reorder.Item
      value={item}
      as="li"
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      whileDrag={{ backgroundColor: 'rgb(34 34 34)', zIndex: 2 }}
      className="group relative flex h-14 items-center gap-3 rounded-cut px-2 hover:bg-ink/6"
    >
      <button
        type="button"
        onClick={() => getPlayback().jumpTo(uid)}
        aria-label={`Play ${track.title} by ${track.artist.name} now`}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <Cover
          artwork={track.artwork}
          title={track.title}
          sizes="40px"
          className="w-10! shrink-0 rounded-cut"
        />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{track.title}</span>
          <span className="block truncate text-sm text-dust">{track.artist.name}</span>
        </span>
      </button>
      <IconButton
        label={`Remove ${track.title}`}
        tip={false}
        size="sm"
        onClick={() => getPlayback().removeFromQueue(uid)}
        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X className="size-4" />
      </IconButton>
      <button
        type="button"
        aria-label={`Move ${track.title}. Drag, or press the up and down arrow keys.`}
        onPointerDown={(event) => controls.start(event)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          event.stopPropagation();
          const to = index + (event.key === 'ArrowUp' ? -1 : 1);
          if (to >= playingAt() + 1 && to <= last) move(to);
        }}
        className="grid size-8 cursor-grab touch-none place-items-center text-dust hover:text-ink active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
    </Reorder.Item>
  );
}

const playingAt = () => getPlayback().state.getState().queue.cursor;
