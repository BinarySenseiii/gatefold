export type Point = { x: number; y: number };

export function iris(change: () => void, { x, y }: Point) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || calm || document.hidden) return change();
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  void document.startViewTransition(change).ready.then(
    () => {
      const time = { duration: 560, easing: 'cubic-bezier(0.3, 0.02, 0.12, 1)' };
      const root = document.documentElement;
      const steady = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] };
      root.animate(steady, { ...time, pseudoElement: '::view-transition-old(root)' });
      root.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`],
          ...steady,
        },
        { ...time, pseudoElement: '::view-transition-new(root)' },
      );
    },
    () => {},
  );
}
