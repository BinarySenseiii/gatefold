'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';
import { toSignIn } from '@/lib/address';
import { askToSignIn, type Reason } from './ask';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> & { reason?: Reason };

export function SignInLink({ reason = 'plain', ...props }: Props) {
  const path = usePathname();
  return (
    <Link
      {...props}
      href={toSignIn({ next: path })}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        askToSignIn({ reason });
      }}
    />
  );
}
