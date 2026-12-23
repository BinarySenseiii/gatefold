import Link from 'next/link';
import type { ReactNode } from 'react';
import { ThemeMenu } from '@/features/theme/theme';
import { Logo } from '@/ui/logo';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gutter py-6">
        <Link href="/" aria-label="Gatefold front page">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/home" className="text-sm font-medium text-dust hover:text-ink">
            Listen without an account
          </Link>
          <ThemeMenu />
        </div>
      </header>
      <div className="gatefold mx-auto grid w-full max-w-[68rem] flex-1 content-center px-[clamp(1.125rem,3.4vw,3rem)] pb-28 md:grid-cols-2">
        <img
          src="/sleeves/02.webp"
          alt=""
          width={800}
          height={800}
          className="hidden size-full min-h-[34rem] rounded-cut object-cover md:block"
        />
        <div className="leaf relative flex flex-col justify-center py-10 md:bg-sleeve md:px-11">
          {children}
        </div>
      </div>
    </main>
  );
}
