import Link from 'next/link';
import type { ReactNode } from 'react';
import { OpenSheet } from '@/features/shell/open-sheet';
import { ThemeMenu } from '@/features/theme/theme';
import { Logo } from '@/ui/logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <OpenSheet>
      <main id="main" className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between gutter py-6">
          <Link href="/" aria-label="Gatefold front page">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/home"
              className="font-semibold underline-offset-4 hover:underline max-sm:hidden"
            >
              Listen without an account
            </Link>
            <ThemeMenu />
          </div>
        </header>
        <div className="flex flex-1 flex-col justify-center gutter pt-4 pb-28">
          <div className="w-full max-w-xl">{children}</div>
        </div>
      </main>
    </OpenSheet>
  );
}
