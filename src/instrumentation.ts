import type { Instrumentation } from 'next';
import { report } from '@/modules/trouble';

export const onRequestError: Instrumentation.onRequestError = (error, _request, { routePath }) =>
  report(error, routePath);
