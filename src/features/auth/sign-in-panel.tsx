'use client';

import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Empty } from '@/ui/empty';
import type { Reason } from './ask';
import { SignInLink } from './sign-in-link';

/** Stands in for a page that only makes sense with an account. */
export function SignInPanel({
  title,
  reason,
  children,
}: {
  title: string;
  reason: Reason;
  children: ReactNode;
}) {
  return (
    <Empty
      title={title}
      action={
        <SignInLink reason={reason} className={buttonVariants()}>
          Sign in
        </SignInLink>
      }
    >
      {children}
    </Empty>
  );
}
