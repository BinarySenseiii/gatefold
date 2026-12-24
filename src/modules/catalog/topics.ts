export type Topic = { slug: string; name: string; line: string; categories: string[] };

const topic = (slug: string, name: string, line: string, ...categories: string[]): Topic => ({
  slug,
  name,
  line,
  categories,
});

export const TOPICS: Topic[] = [
  topic('technology', 'Technology', 'Software, machines and the people behind them.', 'Technology'),
  topic('science', 'Science', 'What we know, and how we found out.', 'Science'),
  topic('history', 'History', 'Long stories about how we got here.', 'History'),
  topic('society', 'Society', 'Lives, places and documentaries.', 'Society', 'Culture'),
  topic('comedy', 'Comedy', 'People being funny on purpose.', 'Comedy'),
  topic('news', 'News', 'Today, explained by reporters.', 'News'),
  topic('crime', 'True crime', 'Cases, courts and unanswered questions.', 'Crime'),
  topic('business', 'Business', 'Work, money and starting things.', 'Business'),
  topic('learning', 'Learning', 'Languages, courses and how to do things.', 'Education'),
  topic('health', 'Health', 'Bodies, minds and looking after them.', 'Health'),
  topic('arts', 'Arts', 'Books, design, food and making things.', 'Arts'),
  topic('stories', 'Stories', 'Drama and fiction for your ears.', 'Fiction'),
  topic('music', 'Music', 'Talk about records and the people who make them.', 'Music'),
  topic('sport', 'Sport', 'Matches, seasons and arguments.', 'Sports'),
];

export const findTopic = (slug: string) => TOPICS.find((one) => one.slug === slug);
