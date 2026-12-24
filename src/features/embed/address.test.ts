import { describe, expect, it } from 'vitest';
import { embedCode, isEmbed } from './address';

describe('the code for another website', () => {
  it('points at the embed page', () => {
    const code = embedCode('/album/audius/al1', 'Moss Atlas', 'https://gatefold.example');
    expect(code).toContain('src="https://gatefold.example/embed/album/audius/al1"');
    expect(code).toContain('title="Moss Atlas on Gatefold"');
  });

  it('keeps a title from breaking out of the code', () => {
    const code = embedCode('/podcast/7', '"><script>alert(1)</script>', 'https://gatefold.example');
    expect(code).not.toContain('<script>');
    expect(code.match(/"/g)).toHaveLength(14);
  });

  it('knows its own pages', () => {
    expect(['/embed/podcast/7', '/embedded', '/home', null].map(isEmbed)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});
