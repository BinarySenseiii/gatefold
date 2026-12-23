import type { Metadata } from 'next';
import Link from 'next/link';
import { Onboarding } from '@/features/onboarding/onboarding';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = { title: 'What you like' };

export default function Page() {
  return (
    <main id="main" className="flex min-h-dvh flex-col">
      <header className="gutter py-6">
        <Link href="/home" aria-label="Gatefold home">
          <Logo />
        </Link>
      </header>
      <Onboarding />
    </main>
  );
}
