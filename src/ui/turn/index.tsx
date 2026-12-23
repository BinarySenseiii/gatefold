'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, useEffect } from 'react';
import { isInside, turnFrames, turnsBack, type Hinge } from './turn';

export { isInside } from './turn';

const TIME = 760;
const PSEUDO = '::view-transition';
const underWay = () =>
  (document as { activeViewTransition?: globalThis.ViewTransition | null }).activeViewTransition;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let last = '';
let running: (() => void) | null = null;

function hinge(inside: boolean): Hinge {
  const leaf = inside && document.querySelector('[data-leaf]')?.getBoundingClientRect();
  if (!leaf) return { along: 'side', at: innerWidth };
  if (leaf.right < innerWidth - 1) return { along: 'side', at: leaf.right };
  const strip = document.querySelector('[data-strip]')?.getBoundingClientRect();
  return { along: 'foot', at: strip?.top ?? innerHeight };
}

function turnThePage(from: string, to: string) {
  if (calm()) return;
  const screen = { width: innerWidth, height: innerHeight };
  const frames = turnFrames(screen, hinge(isInside(from) && isInside(to)));
  const back = turnsBack(from, to);
  const flat = { opacity: 1, mixBlendMode: 'normal', zIndex: 1 };
  const root = document.documentElement;
  const play = (part: 'old' | 'new', turning: boolean) =>
    root.animate(turning ? (back ? frames.toReversed() : frames) : [flat, flat], {
      duration: TIME,
      easing: back ? 'cubic-bezier(0.2, 0.8, 0.3, 1)' : 'cubic-bezier(0.55, 0.05, 0.4, 1)',
      fill: 'both',
      pseudoElement: `${PSEUDO}-${part}(root)`,
    });
  const played = [play('old', !back), play('new', back)];
  const transition = underWay();
  const clear = () => played.forEach((animation) => animation.cancel());
  if (transition) void transition.finished.then(clear, clear);
  running = () =>
    transition ? transition.skipTransition() : played.forEach((animation) => animation.finish());
}

function hurry() {
  running?.();
  running = null;
}

function withoutLookingInside() {
  const root = document.documentElement;
  root.getAnimations = (options) =>
    options?.subtree ? [] : Element.prototype.getAnimations.call(root, options);
  return () => void Reflect.deleteProperty(root, 'getAnimations');
}

export function PageTurn() {
  const path = usePathname();

  useEffect(() => {
    last = path;
  }, [path]);

  useEffect(withoutLookingInside, []);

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
      onEnter={() => turnThePage(last, path)}
    >
      <span aria-hidden className="pointer-events-none fixed top-0 left-0 size-px" />
    </ViewTransition>
  );
}

export function iris(change: () => void, origin: { x: number; y: number }) {
  if (!document.startViewTransition || calm() || document.hidden) return change();
  const { x, y } = origin;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(change);
  void transition.ready.then(
    () => {
      running = () => transition.skipTransition();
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
