import { libraryChange } from '@/modules/library/server';
import { refuse } from '../respond';
import { withLibrary } from './open';

const LARGEST_BODY = 4_000_000;

export const GET = () => withLibrary((home) => home.load());

export const POST = (request: Request) =>
  withLibrary(async (home) => {
    if (Number(request.headers.get('content-length') ?? 0) > LARGEST_BODY)
      return refuse('That change is too large.', 413);
    const parsed = libraryChange.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return refuse('That change could not be read.');
    await home.apply(parsed.data);
    return { ok: true };
  });
