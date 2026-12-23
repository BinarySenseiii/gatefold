import { statisticsAsked } from '@/modules/listening/statistics';
import { listeningStatistics } from '@/modules/listening/statistics.server';
import { withAccount } from '../../account';
import { refuse } from '../../respond';

export const GET = (request: Request) =>
  withAccount(async (db, { id }) => {
    const { searchParams } = new URL(request.url);
    const asked = statisticsAsked.safeParse(Object.fromEntries(searchParams));
    if (!asked.success) return refuse('Those statistics could not be read.');
    return listeningStatistics(db, id, asked.data);
  });
