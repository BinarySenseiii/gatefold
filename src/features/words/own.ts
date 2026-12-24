import { readWords, type Format, type Words } from '@/modules/words';

const keyFor = (ref: string) => `gatefold.words.${ref}`;

export function ownWords(ref: string): Words | null {
  try {
    const kept = JSON.parse(localStorage.getItem(keyFor(ref)) ?? 'null') as {
      text: string;
      format: Format;
    } | null;
    return kept && readWords(kept.text, kept.format);
  } catch {
    return null;
  }
}

export function keepOwn(ref: string, text: string, format: Format): boolean {
  try {
    localStorage.setItem(keyFor(ref), JSON.stringify({ text, format }));
    return true;
  } catch {
    return false;
  }
}

export const forgetOwn = (ref: string) => localStorage.removeItem(keyFor(ref));
