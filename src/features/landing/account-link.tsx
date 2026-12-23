'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { useListener } from '../library/library-provider';

export function AccountLink() {
  const { listener } = useListener();
  return (
    <Link href={listener ? '/library' : '/sign-in'} className="underline-offset-4 hover:underline">
      {listener ? 'Your library' : 'Sign in'}
    </Link>
  );
}

export function JoinLink() {
  const { listener } = useListener();
  if (listener) return null;
  return (
    <Link href="/sign-up" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
      Make an account
    </Link>
  );
}
