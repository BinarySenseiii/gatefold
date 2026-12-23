'use client';

import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Artwork } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { HalfWings } from '@/ui/wings/half';
import { WORLDS, worldOf } from '@/ui/wings/worlds';

export type OnShelf = {
  key: string;
  title: string;
  by: string;
  artwork: Artwork | null;
  label: string;
  edge?: string | null;
  note?: string;
  href?: string;
  onPress?: () => void;
};

const sizeOf = (title: string) =>
  title.length > 26
    ? 'text-[max(1.05rem,calc(var(--shelf)*0.064))]'
    : title.length > 12
      ? 'text-[max(1.2rem,calc(var(--shelf)*0.092))]'
      : 'text-[max(1.4rem,calc(var(--shelf)*0.11))]';

export function Shelf({
  records,
  corner,
}: {
  records: OnShelf[];
  corner?: (at: number) => ReactNode;
}) {
  const [asked, setAsked] = useState(Math.min(2, records.length - 1));
  const out = Math.min(asked, records.length - 1);
  const touched = useRef(false);
  const row = useRef<HTMLUListElement>(null);

  function centre(at: number, smooth: boolean) {
    const list = row.current;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const open = list.clientHeight * Number(getComputedStyle(list).getPropertyValue('--opened'));
    const shut = (list.scrollWidth - open) / Math.max(1, records.length - 1);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({
      left: at * shut + (open - list.clientWidth) / 2,
      behavior: smooth && !calm ? 'smooth' : 'instant',
    });
  }

  const first = useRef(() => centre(out, false));
  useEffect(() => first.current(), []);

  return (
    <div className="bleed">
      <ul
        ref={row}
        style={{
          maxWidth: `calc(var(--shelf) * var(--opened) + ${(records.length - 1) * 7.5}rem)`,
        }}
        className="no-scrollbar flex h-(--shelf) overflow-x-auto overflow-y-hidden overscroll-x-contain"
      >
        {records.map((record, at) => {
          const { key, title, by, artwork, label, edge, note, href, onPress } = record;
          const open = at === out;
          const { deep, page } = WORLDS[worldOf(key)];
          const reach = {
            'aria-label': label,
            onPointerDown: (event: PointerEvent) =>
              void (touched.current = event.pointerType === 'touch'),
            onFocus: () => {
              if (!touched.current) setAsked(at);
            },
            onClick: (event: MouseEvent) => {
              if (touched.current && !open) {
                event.preventDefault();
                setAsked(at);
                centre(at, true);
                return;
              }
              onPress?.();
            },
            className: 'absolute! inset-0 block! text-left -outline-offset-4',
          };
          const face = (
            <>
              <span
                aria-hidden
                className={cn(
                  'absolute inset-0 flex items-center justify-between gap-4 pt-5 pb-5 transition-opacity duration-300 [writing-mode:vertical-rl]',
                  open ? 'opacity-0' : 'delay-300',
                )}
              >
                <span className="min-h-0 truncate spine text-[clamp(1.25rem,2.35cqw,2.35rem)] leading-tight">
                  {title}
                </span>
                {edge && (
                  <span className="shrink-0 text-[clamp(0.8125rem,0.95cqw,1.0625rem)] font-semibold figures">
                    {edge}
                  </span>
                )}
              </span>
              <span
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(90deg,rgb(255_255_255/0.28),rgb(255_255_255/0)_7px,rgb(0_0_0/0)_calc(100%-12px),rgb(0_0_0/0.2))]"
              />
              <span
                aria-hidden
                className={cn(
                  'absolute inset-y-0 left-0 flex w-[calc(var(--shelf)*var(--opened))] transition-opacity duration-250 perspective-[1400px]',
                  !open && 'opacity-0 delay-300',
                )}
              >
                <Cover
                  artwork={artwork}
                  title={title}
                  sizes="(min-width: 56rem) 24vw, 208px"
                  className="h-full! w-(--shelf)! shrink-0"
                />
                <span
                  style={{ transform: open ? 'none' : 'rotateY(-88deg)' }}
                  className="relative min-w-0 flex-1 origin-left bg-(--front) text-chalk transition-transform duration-800 ease-out-soft"
                >
                  <HalfWings seed={key} open={open} className="absolute inset-0 size-full" />
                  <span className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.42),rgb(0_0_0/0.08)_26px,rgb(255_255_255/0.07)_44px,rgb(255_255_255/0)_90px),linear-gradient(0deg,var(--front),color-mix(in_srgb,var(--front)_75%,transparent)_26%,transparent_58%)]" />
                  <span className="absolute inset-x-3 bottom-3 block text-shadow-[0_0_14px_var(--front),0_0_5px_var(--front)] md:inset-x-5 md:bottom-5">
                    <span
                      className={cn(
                        'line-clamp-3 pb-[0.08em] spine wrap-anywhere',
                        sizeOf(title),
                        'leading-[0.98]',
                      )}
                    >
                      {title}
                    </span>
                    <span className="mt-1.5 block truncate text-[max(0.9375rem,calc(var(--shelf)*0.043))] leading-snug font-semibold">
                      {by}
                    </span>
                    {note && (
                      <span className="block truncate text-[max(0.8125rem,calc(var(--shelf)*0.037))] leading-snug">
                        {note}
                      </span>
                    )}
                  </span>
                </span>
              </span>
            </>
          );
          return (
            <li
              key={key}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setAsked(at)}
              style={{ '--front': deep, '--back-of': page } as CSSProperties}
              className={cn(
                'relative min-w-11 overflow-hidden bg-(--front) text-(--back-of) transition-[flex-grow,flex-basis] duration-700 ease-out-soft md:min-w-8 dark:bg-(--back-of) dark:text-(--front)',
                open ? 'shrink-0 grow-0 basis-[calc(var(--shelf)*var(--opened))]' : 'grow basis-0',
              )}
            >
              {href ? (
                <Link href={href} {...reach}>
                  {face}
                </Link>
              ) : (
                <Button variant="plain" size="none" {...reach}>
                  {face}
                </Button>
              )}
              {open && corner && (
                <span className="absolute top-2 right-2 animate-in delay-300 duration-500 fill-mode-backwards fade-in">
                  {corner(at)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
