import type { ProviderId } from '@/modules/catalog';

const NAMES: Record<ProviderId, string> = { audius: 'Audius', archive: 'the Internet Archive' };

export function ProviderNote({ unavailable }: { unavailable: ProviderId[] }) {
  if (!unavailable.length) return null;
  const names = unavailable.map((id) => NAMES[id]).join(' and ');
  return (
    <p role="status" className="mt-6 gutter text-sm text-dust">
      {names.charAt(0).toUpperCase() + names.slice(1)} did not answer just now, so some music is
      missing. Reload the page to try again.
    </p>
  );
}
