'use client';

import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import type { Artwork } from '@/modules/catalog';
import { Mark } from './logo';

type Props = {
  artwork: Artwork | null;
  title: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
  alt?: string;
};

function onMirror(url: string, mirror: string): string {
  try {
    const next = new URL(url);
    next.host = new URL(mirror).host;
    return next.toString();
  } catch {
    return url;
  }
}

const PATIENCE = 4000;

export function Cover({ artwork, title, sizes = '200px', eager, className, alt = '' }: Props) {
  const [failed, setFailed] = useState<{ of: string; tries: number }>({ of: '', tries: 0 });
  const key = artwork?.medium ?? '';
  const tries = failed.of === key ? failed.tries : 0;
  const mirror = tries > 0 ? artwork?.mirrors[tries - 1] : undefined;
  const lost = !artwork || (tries > 0 && !mirror);
  const image = useRef<HTMLImageElement>(null);
  const another = Boolean(artwork?.mirrors[tries]);

  useEffect(() => {
    const element = image.current;
    if (!element || !another || element.complete) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (!entry?.isIntersecting) return;
      timer = setTimeout(() => {
        if (!element.complete) setFailed({ of: key, tries: tries + 1 });
      }, PATIENCE);
    });
    watch.observe(element);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [key, tries, another]);

  if (lost) {
    return (
      <span
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={cn(
          '@container relative grid aspect-square w-full place-items-end overflow-hidden bg-lift',
          className,
        )}
      >
        {title ? (
          <span
            aria-hidden
            className="line-clamp-4 w-full p-[9cqw] text-[max(0.6rem,12cqw)] leading-[1.05] heading text-dust"
          >
            {title}
          </span>
        ) : (
          <Mark className="m-auto h-[32%] w-2/5 text-track" />
        )}
      </span>
    );
  }

  const url = (value: string) => (mirror ? onMirror(value, mirror) : value);
  const single = artwork.small === artwork.large;
  return (
    <img
      ref={image}
      src={url(artwork.medium)}
      srcSet={
        single
          ? undefined
          : `${url(artwork.small)} 150w, ${url(artwork.medium)} 480w, ${url(artwork.large)} 1000w`
      }
      sizes={single ? undefined : sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed({ of: key, tries: tries + 1 })}
      className={cn('aspect-square w-full bg-lift object-cover', className)}
    />
  );
}
