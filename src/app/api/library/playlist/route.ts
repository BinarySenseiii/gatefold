import { z } from 'zod';
import { refuse } from '../../respond';
import { withLibrary } from '../open';

export const GET = (request: Request) =>
  withLibrary(async (home) => {
    const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
    if (!id.success) return refuse('That is not a playlist.');
    return (await home.playlist(id.data)) ?? refuse('That playlist is not in your library.', 404);
  });
