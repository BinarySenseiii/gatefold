import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Onboarding } from '@/features/onboarding/onboarding';
import { OpenSheet } from '@/features/shell/open-sheet';
import { toSignIn } from '@/lib/address';
import { getAccount } from '@/modules/auth/server';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = { title: 'What you like' };

export default async function Page() {
  if (!(await getAccount())) redirect(toSignIn({ next: '/onboarding', why: 'taste' }));
  return (
    <OpenSheet>
      <main id="main" className="@container flex min-h-dvh flex-col">
        <header className="gutter py-6">
          <Link href="/home" aria-label="Gatefold home">
            <Logo />
          </Link>
        </header>
        <Onboarding />
      </main>
    </OpenSheet>
  );
}
