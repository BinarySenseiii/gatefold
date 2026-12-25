import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/ui/logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="flex h-20 shrink-0 items-center justify-between gutter">
        <Link href="/" aria-label="Gatefold front page" className="rounded-md">
          <Logo />
        </Link>
        <Link
          href="/home"
          className="rounded-md text-dust transition-colors hover:text-ink max-sm:text-sm"
        >
          Listen without an account
        </Link>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-4 pt-2 pb-24">
        <div className="relative isolate w-full max-w-md">
          <span
            aria-hidden
            className="absolute inset-[8%] -z-1 animate-breathe rounded-2xl bg-glow opacity-40 blur-[70px]"
          />
          <div className="rounded-2xl bg-panel p-7 md:p-9">{children}</div>
        </div>
      </div>
    </main>
  );
}
