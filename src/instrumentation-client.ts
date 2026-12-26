import { isEmbed } from '@/features/embed/address';
import { report, troubleIsReported } from '@/modules/trouble';

if (troubleIsReported && !isEmbed(location.pathname)) {
  addEventListener('error', ({ error }) => void report(error, location.pathname));
  addEventListener('unhandledrejection', ({ reason }) => void report(reason, location.pathname));
}
