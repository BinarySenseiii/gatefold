export const veil =
  'fixed inset-0 z-60 bg-veil backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';

export const menuSurface =
  'z-70 max-h-[min(70vh,30rem)] min-w-56 overflow-x-hidden overflow-y-auto rounded-lg bg-panel p-2 text-popover-foreground dark:bg-lift shadow-pop data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95';

export const menuItem =
  "relative flex h-11 cursor-pointer items-center gap-3 rounded-md px-3.5 text-base font-medium text-ink outline-none select-none data-disabled:pointer-events-none data-disabled:text-dust/60 data-highlighted:bg-ink/8 data-[state=open]:bg-ink/8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-dust";

export const menuSeparator = 'mx-3.5 my-1.5 h-px bg-ink/10';
export const menuLabel = 'px-3.5 pt-1.5 pb-1 text-sm text-dust';
