import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SignInDialog } from '@/features/auth/sign-in-dialog';
import { Dock } from '@/features/player/dock';
import { NewPlaylistDialog } from '@/features/playlist/name-dialog';
import { SmartPlaylistDialog } from '@/features/playlist/smart-dialog';
import { FIRST_PAINT } from '@/features/theme/first-paint';
import { CommandPalette } from '@/features/shell/command';
import { Frame } from '@/features/shell/frame';
import { shareCard } from '@/lib/share-card';
import { supabaseEnv } from '@/modules/auth/env';
import { getAccount } from '@/modules/auth/server';
import './globals.css';

const mona = localFont({
  src: '../../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2',
  weight: '200 900',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
  variable: '--font-mona',
  display: 'swap',
});

function siteAddress() {
  const live = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.NEXT_PUBLIC_SITE_URL ?? (live ? `https://${live}` : 'http://localhost:3000');
}

export const metadata: Metadata = {
  metadataBase: new URL(siteAddress()),
  title: { default: 'Gatefold', template: '%s on Gatefold' },
  description:
    'A free, open-source player for independent artists, openly licensed records and live concert tapes.',
  applicationName: 'Gatefold',
  openGraph: shareCard(),
};

export const viewport: Viewport = {
  themeColor: '#16171d',
  colorScheme: 'dark light',
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const account = await getAccount();
  return (
    <html lang="en" className={mona.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-90 rounded-full bg-ink px-5 py-3 font-medium text-room focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to the music
        </a>
        <Frame
          listener={account}
          accountReady={Boolean(process.env.DATABASE_URL)}
          around={
            <>
              <Dock />
              <CommandPalette />
              <NewPlaylistDialog />
              <SmartPlaylistDialog />
              <SignInDialog accountsOpen={supabaseEnv !== null} />
            </>
          }
        >
          {children}
        </Frame>
      </body>
    </html>
  );
}
