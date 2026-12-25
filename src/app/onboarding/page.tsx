import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Onboarding } from '@/features/onboarding/onboarding';
import { toSignIn } from '@/lib/address';
import { getAccount } from '@/modules/auth/server';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = { title: 'What you like' };

export default async function Page() {
  if (!(await getAccount())) redirect(toSignIn({ next: '/onboarding', why: 'taste' }));
  return (
    <main id="main" className="@container mx-auto flex min-h-dvh max-w-5xl flex-col">
      <header className="flex h-20 items-center gutter">
        <Link href="/home" aria-label="Gatefold home" className="rounded-md">
          <Logo />
        </Link>
      </header>
      <Onboarding />
    </main>
  );
}
