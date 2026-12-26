import { sourceNames, type ProviderId } from '@/modules/catalog';
import { capital } from '@/ui/format';

export function ProviderNote({ unavailable }: { unavailable: ProviderId[] }) {
  if (!unavailable.length) return null;
  return (
    <p role="status" className="mt-6 gutter text-sm text-dust">
      {capital(sourceNames(unavailable))} did not answer just now, so something is missing here.
      Reload the page to try again.
    </p>
  );
}
