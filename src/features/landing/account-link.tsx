'use client';

import Link from 'next/link';
import { buttonStyle } from '@/ui/button';
import { useListener } from '../library/library-provider';

export function AccountLink() {
  const { listener } = useListener();
  return (
    <Link href={listener ? '/library' : '/sign-in'} className="text-ink/80 hover:text-ink">
      {listener ? 'Your library' : 'Sign in'}
    </Link>
  );
}

export function JoinLink() {
  const { listener } = useListener();
  if (listener) return null;
  return (
    <Link href="/sign-up" className={buttonStyle('line', 'lg')}>
      Make an account
    </Link>
  );
}
