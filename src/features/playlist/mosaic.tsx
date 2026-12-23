'use client';

import { cn } from '@/lib/utils';
import { useTracks } from '@/modules/catalog/react';
import { Cover } from '@/ui/cover';

export function Mosaic({
  refs,
  title,
  className,
}: {
  refs: string[];
  title: string;
  className?: string;
}) {
  const { here } = useTracks(refs.slice(0, 12));
  const seen = new Set<string>();
  const sleeves = here.filter(({ artwork }) => {
    if (!artwork || seen.has(artwork.medium)) return false;
    seen.add(artwork.medium);
    return true;
  });
  if (sleeves.length < 4)
    return (
      <Cover
        artwork={sleeves[0]?.artwork ?? null}
        title={title}
        sizes="(min-width: 68rem) 20vw, 45vw"
        className={cn('rounded-cut', className)}
      />
    );
  return (
    <span className={cn('grid aspect-square grid-cols-2 overflow-hidden rounded-cut', className)}>
      {sleeves.slice(0, 4).map((track) => (
        <Cover key={track.ref} artwork={track.artwork} title={track.title} sizes="160px" />
      ))}
    </span>
  );
}
