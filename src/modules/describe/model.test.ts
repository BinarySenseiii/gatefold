import { afterEach, describe, expect, it, vi } from 'vitest';
import { askModel, serviceFrom } from './model';

const service = { url: 'https://ai.example/chat', key: 'k', model: 'openai/gpt-oss-120b' };
const answer = (content: string, status = 200) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ choices: [{ message: { content } }] }, { status })),
  );
const sent = () => {
  const [, request] = vi.mocked(fetch).mock.calls[0]!;
  return JSON.parse(String(request!.body));
};

afterEach(() => vi.unstubAllGlobals());

describe('asking an AI service', () => {
  it('is off until all three settings are there', () => {
    const env = { DESCRIBE_AI_URL: service.url, DESCRIBE_AI_KEY: 'k', DESCRIBE_AI_MODEL: 'm' };
    expect(serviceFrom(env)).toEqual({ ...service, model: 'm' });
    expect(serviceFrom({ ...env, DESCRIBE_AI_KEY: '' })).toBeNull();
    expect(serviceFrom({ ...env, DESCRIBE_AI_URL: 'groq' })).toBeNull();
  });

  it('keeps only styles and feelings the app knows', async () => {
    answer(JSON.stringify({ styles: ['Ambient', 'Sadcore'], tempo: [60, 80], arc: 'falling' }));
    const wish = await askModel('the last scene of a sad film', service);
    expect(wish).toMatchObject({ styles: ['Ambient'], tempo: [60, 80], arc: 'falling', words: '' });
  });

  it('asks a thinking model to think briefly, and leaves the setting out for others', async () => {
    answer('{}');
    await askModel('calm', service);
    expect(sent()).toMatchObject({ reasoning_effort: 'low' });
    answer('{}');
    await askModel('calm', { ...service, model: 'other' });
    expect(sent()).not.toHaveProperty('reasoning_effort');
  });

  it.each([
    ['is cut short', '{"styles": ["Amb', 200],
    ['is over its limit', '{}', 429],
  ])('fails when the service %s', async (_, content, status) => {
    answer(content, status);
    await expect(askModel('calm', service)).rejects.toThrow();
  });
});
