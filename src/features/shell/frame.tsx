'use client';

import { usePathname } from 'next/navigation';
import type { ComponentProps, ReactNode } from 'react';
import { isEmbed } from '../embed/address';
import { Providers } from '../providers';
import { ThemeProvider } from '../theme/theme';

type Props = ComponentProps<typeof Providers> & { around: ReactNode };

export function Frame({ children, around, ...rest }: Props) {
  if (isEmbed(usePathname())) return <ThemeProvider>{children}</ThemeProvider>;
  return (
    <Providers {...rest}>
      {children}
      {around}
    </Providers>
  );
}
