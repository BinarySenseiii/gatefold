'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, useEffect } from 'react';
export { dyeCurtain } from './dye';
import { curtainFrames, isInside, wayBetween, type Box } from './shape';

const TIME = 580;
const PSEUDO = '::view-transition';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the reader was before this page. */
let last = '';

/** Parts marked `data-frame` stand still while the page between them changes. */
function pageBox(framed: boolean): Box {
  const rect = (name: string) =>
    [...document.querySelectorAll(`[data-frame="${name}"]`)]
      .map((element) => element.getBoundingClientRect())
      .find((one) => one.width > 0 && one.height > 0);
  return {
    left: (framed && rect('rail')?.right) || 0,
    top: 0,
    right: (framed && rect('side')?.left) || innerWidth,
    bottom: Math.min(innerHeight, rect('dock')?.top ?? Infinity, rect('tabs')?.top ?? Infinity),
  };
}

function drawCurtain(from: string, to: string) {
  if (calm()) return;
  const screen = { width: innerWidth, height: innerHeight };
  const box = pageBox(isInside(from) && isInside(to));
  const { leaving, arriving } = curtainFrames(screen, box, wayBetween(from, to));
  const steady = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] };
  const root = document.documentElement;
  const play = (part: 'old' | 'new', clipPath: string[]) =>
    root.animate(
      { clipPath, ...steady },
      { duration: TIME, fill: 'both', pseudoElement: `${PSEUDO}-${part}(root)` },
    );
  play('old', leaving);
  play('new', arriving);
}

/** Whoever presses something has seen enough. */
function hurry() {
  for (const animation of document.getAnimations()) {
    const effect = animation.effect;
    if (effect instanceof KeyframeEffect && effect.pseudoElement?.startsWith(PSEUDO))
      animation.finish();
  }
}

/**
 * Sits in the root layout and draws a curtain across each change of page. The
 * next page is already rendered when it starts, so it covers no waiting and
 * adds none. Back and Forward skip it, which React does to keep them instant.
 */
export function Curtain() {
  const path = usePathname();

  useEffect(() => {
    last = path;
  }, [path]);

  useEffect(() => {
    window.addEventListener('pointerdown', hurry, true);
    window.addEventListener('keydown', hurry, true);
    return () => {
      window.removeEventListener('pointerdown', hurry, true);
      window.removeEventListener('keydown', hurry, true);
    };
  }, []);

  return (
    <ViewTransition
      key={path}
      enter="page-mark"
      exit="page-mark"
      default="none"
      onEnter={() => drawCurtain(last, path)}
    >
      <span aria-hidden className="pointer-events-none fixed top-0 left-0 size-px" />
    </ViewTransition>
  );
}

/** Opens a circle from a point, for changes that touch the whole room at once. */
export function iris(change: () => void, origin: { x: number; y: number }) {
  if (!document.startViewTransition || calm() || document.hidden) return change();
  const { x, y } = origin;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  void document.startViewTransition(change).ready.then(
    () => {
      const time = { duration: 560, easing: 'cubic-bezier(0.3, 0.02, 0.12, 1)' };
      const root = document.documentElement;
      const steady = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] };
      root.animate(steady, { ...time, pseudoElement: `${PSEUDO}-old(root)` });
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`],
          ...steady,
        },
        { ...time, pseudoElement: `${PSEUDO}-new(root)` },
      );
    },
    () => {},
  );
}
