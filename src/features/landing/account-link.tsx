'use client';

import Link from 'next/link';
import { useListener } from '../library/library-provider';

export function AccountLink() {
  const { listener } = useListener();
  return (
    <Link
      href={listener ? '/library' : '/sign-in'}
      className="flex h-11 items-center opacity-80 transition-opacity hover:opacity-100"
    >
      {listener ? 'Your library' : 'Sign in'}
    </Link>
  );
}
