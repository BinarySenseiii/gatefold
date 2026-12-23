/** Everything that opens over the page fades its veil and comes and goes the same way. */
export const veil =
  'fixed inset-0 z-60 bg-veil data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';

export const menuSurface =
  'z-70 max-h-[min(70vh,30rem)] min-w-56 overflow-x-hidden overflow-y-auto rounded-cut border border-crease bg-popover py-1.5 text-popover-foreground shadow-pop data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95';

export const menuItem =
  "relative flex h-10 cursor-pointer items-center gap-3 px-3.5 text-sm text-ink outline-none select-none data-disabled:pointer-events-none data-disabled:text-dust/60 data-highlighted:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-dust";

export const menuSeparator = 'my-1.5 h-px bg-crease';
export const menuLabel = 'px-3.5 pt-1.5 pb-1 text-xs text-dust';
