'use client';

import { useEffect } from 'react';
import { commandFor } from '../player/commands';
import { useCommands } from '../player/use-commands';

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

function claimed(event: KeyboardEvent): boolean {
  if (!(event.target instanceof HTMLElement)) return false;
  if (event.target.closest('[role=menu][data-state=closed]')) return false;
  const role = event.target.closest('[role]')?.getAttribute('role') ?? '';
  if (
    /^(slider|menu|menuitem|dialog|tab|radio|switch|option|combobox)$/.test(role) &&
    role !== 'dialog'
  )
    return true;
  if (event.code.startsWith('Arrow') && event.target.closest('button[aria-label^=Move]'))
    return true;
  return event.code === 'Space' && Boolean(event.target.closest('button, a, summary'));
}

export function Shortcuts() {
  const { now, run } = useCommands();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const command = commandFor(event, now);
      if (!command) return;
      if (!command.key.mod && (typing(event.target) || claimed(event))) return;
      event.preventDefault();
      run(command);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [now, run]);

  return null;
}
