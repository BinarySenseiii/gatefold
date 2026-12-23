import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SignInDialog } from '@/features/auth/sign-in-dialog';
import { Dock } from '@/features/player/dock';
import { NewPlaylistDialog } from '@/features/playlist/name-dialog';
import { SmartPlaylistDialog } from '@/features/playlist/smart-dialog';
import { Providers } from '@/features/providers';
import { FIRST_PAINT } from '@/features/theme/first-paint';
import { CommandPalette } from '@/features/shell/command';
import { TabBar } from '@/features/shell/nav';
import { supabaseEnv } from '@/modules/auth/env';
import { getAccount } from '@/modules/auth/server';
import { Curtain } from '@/ui/curtain';
import './globals.css';

/** Preloads the Latin set. globals.css loads the other scripts as they are needed. */
const archivo = localFont({
  src: '../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2',
  weight: '100 900',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: { default: 'Gatefold', template: '%s on Gatefold' },
  description:
    'A free, open-source player for independent artists, openly licensed records and live concert tapes.',
  applicationName: 'Gatefold',
};

export const viewport: Viewport = {
  themeColor: '#090909',
  colorScheme: 'dark light',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  return (
    <html
      lang="en"
      className={archivo.variable}
      suppressHydrationWarning
      // Its own name, said aloud: React leaves the page out of a transition otherwise.
      style={{ viewTransitionName: 'root' }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-90 bg-ink px-4 py-3 font-medium text-room focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to the music
        </a>
        <Providers listener={account} accountReady={Boolean(process.env.DATABASE_URL)}>
          {children}
          <Curtain />
          <TabBar />
          <Dock />
          <CommandPalette />
          <NewPlaylistDialog />
          <SmartPlaylistDialog />
          <SignInDialog accountsOpen={supabaseEnv !== null} />
        </Providers>
      </body>
    </html>
  );
}
