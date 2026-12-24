import type { NextRequest } from 'next/server';
import { isPodcast, isRef, parseRef } from '@/modules/catalog';
import { podcasts } from '@/modules/catalog/server';
import { readTranscript } from '@/modules/words/server';
import { refuse, respond } from '../respond';

const trusted = process.env.PODCAST_INDEX_URL ? new URL(process.env.PODCAST_INDEX_URL).host : null;

export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get('ref');
  if (!isRef(ref) || !isPodcast(ref)) return refuse('Send an episode.');
  return respond(async () => {
    const written = await podcasts.transcripts(parseRef(ref)!.id);
    return { words: await readTranscript(written, trusted) };
  }, 3600);
}
