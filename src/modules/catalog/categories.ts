export type CategoryQuery = {
  genres?: string[];
  moods?: string[];
  bpm?: [number, number];
  /** Internet Archive subject words. */
  subjects?: string[];
};

export type Category = {
  slug: string;
  name: string;
  kind: 'genre' | 'mood';
  line: string;
  query: CategoryQuery;
};

const genre = (slug: string, name: string, line: string, genres: string[], subjects: string[]) =>
  ({ slug, name, kind: 'genre', line, query: { genres, subjects } }) satisfies Category;

const mood = (slug: string, name: string, line: string, query: CategoryQuery) =>
  ({ slug, name, kind: 'mood', line, query }) satisfies Category;

export const GENRES: Category[] = [
  genre(
    'electronic',
    'Electronic',
    'Synths, drum machines and everything patched between them.',
    ['Electronic', 'Techno', 'House'],
    ['electronic', 'techno'],
  ),
  genre(
    'hip-hop',
    'Hip-hop',
    'Beats first, words close behind.',
    ['Hip-Hop/Rap'],
    ['hip-hop', 'hiphop'],
  ),
  genre(
    'ambient',
    'Ambient',
    'Slow weather for the room you are in.',
    ['Ambient'],
    ['ambient', 'drone'],
  ),
  genre('lo-fi', 'Lo-fi', 'Tape hiss, soft keys, no hurry.', ['Lo-Fi'], ['lo-fi', 'lofi']),
  genre('jazz', 'Jazz', 'Players listening to each other.', ['Jazz'], ['jazz']),
  genre(
    'rock',
    'Rock',
    'Loud guitars and the people who mean it.',
    ['Rock', 'Punk'],
    ['rock', 'punk'],
  ),
  genre(
    'indie',
    'Indie',
    'Songs that never asked a label first.',
    ['Alternative', 'Acoustic'],
    ['indie', 'indiepop'],
  ),
  genre(
    'r-and-b',
    'R&B',
    'Voices up front, bass underneath.',
    ['R&B/Soul', 'Funk'],
    ['soul', 'funk'],
  ),
  genre('pop', 'Pop', 'Hooks from outside the charts.', ['Pop', 'Hyperpop'], ['pop']),
  genre(
    'classical',
    'Classical',
    'Composed, scored and played straight through.',
    ['Classical'],
    ['classical', 'modern classical'],
  ),
  genre('metal', 'Metal', 'Down-tuned and unapologetic.', ['Metal'], ['metal']),
  genre(
    'world',
    'Around the world',
    'Latin, reggae, folk and regional sounds.',
    ['World', 'Latin', 'Reggae', 'Folk'],
    ['folk', 'world', 'dub'],
  ),
];

export const MOODS: Category[] = [
  mood('focus', 'Focus', 'Steady, quiet, easy to forget is on.', {
    genres: ['Lo-Fi', 'Ambient'],
    moods: ['Peaceful', 'Cool'],
    bpm: [60, 110],
    subjects: ['ambient'],
  }),
  mood('deep-work', 'Deep work', 'Long shapes for long tasks.', {
    genres: ['Ambient', 'Electronic', 'Techno'],
    moods: ['Peaceful', 'Sophisticated', 'Serious'],
    subjects: ['minimal', 'dub techno'],
  }),
  mood('relax', 'Relax', 'Shoulders down.', {
    moods: ['Easygoing', 'Peaceful'],
    bpm: [60, 115],
    subjects: ['downtempo', 'chillout'],
  }),
  mood('workout', 'Workout', 'Fast enough to keep up with.', {
    moods: ['Energizing', 'Fiery'],
    bpm: [120, 175],
    subjects: ['drum and bass', 'breakbeat'],
  }),
  mood('driving', 'Driving', 'For roads with nobody on them.', {
    moods: ['Cool', 'Defiant', 'Energizing'],
    bpm: [88, 132],
    subjects: ['synthwave', 'krautrock'],
  }),
  mood('party', 'Party', 'Turn the lights off, turn this up.', {
    moods: ['Upbeat', 'Excited', 'Rowdy'],
    bpm: [100, 150],
    subjects: ['house', 'disco'],
  }),
  mood('sleep', 'Sleep', 'Fades before you notice.', {
    genres: ['Ambient', 'Classical'],
    moods: ['Peaceful', 'Tender'],
    subjects: ['drone', 'ambient'],
  }),
  mood('sad', 'Sad', 'Company for a low evening.', {
    moods: ['Melancholy', 'Yearning'],
    subjects: ['slowcore', 'melancholic'],
  }),
  mood('romantic', 'Romantic', 'Close and unhurried.', {
    moods: ['Romantic', 'Sensual', 'Tender'],
    subjects: ['acoustic'],
  }),
  mood('cinematic', 'Cinematic', 'Scores for scenes that do not exist yet.', {
    genres: ['Soundtrack', 'Classical'],
    subjects: ['soundtrack', 'cinematic'],
  }),
  mood('nostalgic', 'Nostalgic', 'Sounds like a year you remember.', {
    moods: ['Sentimental', 'Yearning'],
    bpm: [60, 125],
    subjects: ['nostalgic', 'chiptune'],
  }),
];

export const CATEGORIES: Category[] = [...GENRES, ...MOODS];

export function findCategory(slug: string): Category | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}
