import type { Metadata } from 'next';
import { SettingsPage } from '@/features/settings/settings-page';
import { PhoneTop } from '@/features/shell/nav';

export const metadata: Metadata = { title: 'Settings' };

export default function Page() {
  return (
    <>
      <PhoneTop />
      <SettingsPage />
    </>
  );
}
