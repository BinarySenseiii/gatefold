'use client';

import { clsx } from 'clsx';
import { ContextMenu, DropdownMenu } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';

/** Dropdown and context menus share a shape, so one set of items serves both. */
export type MenuKit = Pick<
  typeof DropdownMenu,
  'Item' | 'Separator' | 'Sub' | 'SubTrigger' | 'SubContent' | 'Portal' | 'Label'
>;

const surface =
  'pop z-70 max-h-[min(70vh,30rem)] min-w-56 overflow-y-auto rounded-cut border border-crease bg-sleeve py-1.5 shadow-[0_18px_50px_rgb(0_0_0/0.6)]';
export const menuItemStyle =
  'flex h-10 cursor-pointer items-center gap-3 px-3.5 text-sm text-ink outline-none select-none data-disabled:pointer-events-none data-disabled:text-dust/60 data-highlighted:bg-lift data-[state=open]:bg-lift [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-dust';
export const subSurface = surface;

export function Dropdown({
  trigger,
  children,
  align = 'end',
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
}) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={surface}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function Context({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return (
    <ContextMenu.Root modal={false}>
      <ContextMenu.Trigger asChild>{trigger}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content collisionPadding={12} className={surface}>
          {children}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

export function MenuItem({
  kit = DropdownMenu,
  icon,
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenu.Item> & { kit?: MenuKit; icon?: ReactNode }) {
  return (
    <kit.Item className={clsx(menuItemStyle, className)} {...props}>
      {icon}
      {children}
    </kit.Item>
  );
}

export function MenuLine({ kit = DropdownMenu }: { kit?: MenuKit }) {
  return <kit.Separator className="my-1.5 h-px bg-crease" />;
}

export const dropdownKit: MenuKit = DropdownMenu;
export const contextKit = ContextMenu as unknown as MenuKit;
