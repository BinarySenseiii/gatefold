'use client';

import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { Button } from '@/components/ui/button';
import { SettingRow } from '@/ui/setting';

type InstallAsk = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const useAsk = create<{ ask: InstallAsk | null; installed: boolean }>(() => ({
  ask: null,
  installed: false,
}));

export function watchForInstall(): () => void {
  const offered = (event: Event) => {
    event.preventDefault();
    useAsk.setState({ ask: event as InstallAsk });
  };
  const installed = () => useAsk.setState({ ask: null, installed: true });
  window.addEventListener('beforeinstallprompt', offered);
  window.addEventListener('appinstalled', installed);
  return () => {
    window.removeEventListener('beforeinstallprompt', offered);
    window.removeEventListener('appinstalled', installed);
  };
}

type Where = 'inside' | 'iphone' | 'mac' | 'browser';

function whereNow(): Where {
  const alone =
    matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true);
  if (alone) return 'inside';
  const { userAgent, maxTouchPoints } = navigator;
  const mac = /Macintosh/.test(userAgent);
  if (/iPhone|iPad|iPod/.test(userAgent) || (mac && maxTouchPoints > 1)) return 'iphone';
  return mac && /Safari/.test(userAgent) && !/Chrom/.test(userAgent) ? 'mac' : 'browser';
}

const still = () => () => {};
const useWhere = () => useSyncExternalStore(still, whereNow, () => 'browser' as const);

const NOTES: Record<Where, string> = {
  inside: 'Gatefold is on this device and opens in its own window.',
  iphone:
    'In Safari, tap Share, then Add to Home Screen. Do this before you download music, because the installed app keeps its own copy.',
  mac: 'In Safari, open the File menu and choose Add to Dock.',
  browser: 'Open your browser’s menu and choose Install or Add to Home screen.',
};

export function InstallRow() {
  const where = useWhere();
  const { ask, installed } = useAsk();
  const done = where === 'inside' || installed;
  const offer = async () => {
    if (!ask) return;
    await ask.prompt();
    await ask.userChoice;
    useAsk.setState({ ask: null });
  };
  return (
    <SettingRow
      title={done ? 'Installed' : 'Install Gatefold'}
      note={
        done
          ? NOTES.inside
          : ask
            ? 'It opens in its own window, and works with no internet.'
            : NOTES[where]
      }
    >
      {ask && !done && <Button onClick={() => void offer()}>Install</Button>}
    </SettingRow>
  );
}
