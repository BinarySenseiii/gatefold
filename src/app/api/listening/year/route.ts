import { yearAsked } from '@/modules/listening/statistics';
import { yearOfListening } from '@/modules/listening/year.server';
import { withAccount } from '../../account';
import { refuse } from '../../respond';

export const GET = (request: Request) =>
  withAccount(async (db, { id }) => {
    const { searchParams } = new URL(request.url);
    const asked = yearAsked.safeParse(Object.fromEntries(searchParams));
    if (!asked.success) return refuse('That year could not be read.');
    return yearOfListening(db, id, asked.data);
  });
