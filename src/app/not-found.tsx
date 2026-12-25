import type { Metadata } from 'next';
import { AppShell } from '@/features/shell/app-shell';
import { Nowhere } from '@/features/shell/nowhere';

export const metadata: Metadata = { title: 'Not found' };

export default function NotFound() {
  return (
    <AppShell>
      <Nowhere />
    </AppShell>
  );
}
