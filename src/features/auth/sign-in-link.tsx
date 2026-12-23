'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';
import { askToSignIn, type Reason } from './ask';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> & { reason?: Reason };

/** Opens sign-in in place. Still a real link, so it works in a new tab. */
export function SignInLink({ reason = 'plain', ...props }: Props) {
  const path = usePathname();
  return (
    <Link
      {...props}
      href={`/sign-in?next=${encodeURIComponent(path)}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        askToSignIn({ reason });
      }}
    />
  );
}
