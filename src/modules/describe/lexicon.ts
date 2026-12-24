export const STYLES = [
  'Electronic',
  'Rock',
  'Metal',
  'Alternative',
  'Hip-Hop/Rap',
  'Experimental',
  'Punk',
  'Folk',
  'Pop',
  'Ambient',
  'Soundtrack',
  'World',
  'Jazz',
  'Acoustic',
  'Funk',
  'R&B/Soul',
  'Classical',
  'Reggae',
  'Country',
  'Blues',
  'Latin',
  'Lo-Fi',
  'Hyperpop',
  'Dancehall',
  'Techno',
  'Trap',
  'House',
  'Tech House',
  'Deep House',
  'Disco',
  'Electro',
  'Jungle',
  'Trance',
  'Future Bass',
  'Tropical House',
  'Downtempo',
  'Drum & Bass',
  'Dubstep',
  'Vaporwave',
  'Devotional',
] as const;

export const FEELINGS = [
  'Peaceful',
  'Romantic',
  'Sentimental',
  'Tender',
  'Easygoing',
  'Yearning',
  'Sophisticated',
  'Sensual',
  'Cool',
  'Gritty',
  'Melancholy',
  'Serious',
  'Brooding',
  'Fiery',
  'Defiant',
  'Aggressive',
  'Rowdy',
  'Excited',
  'Energizing',
  'Empowering',
  'Stirring',
  'Upbeat',
] as const;

type Style = (typeof STYLES)[number];
type Feeling = (typeof FEELINGS)[number];

export type Meaning = {
  styles?: Style[];
  feelings?: Feeling[];
  tempo?: [number, number];
  hint?: true;
};

const style = (...styles: Style[]): Meaning => ({ styles });
const scene = (styles: Style[], feelings: Feeling[], tempo?: [number, number]): Meaning => ({
  styles,
  feelings,
  tempo,
  hint: true,
});

export const LEXICON: [pattern: string, meaning: Meaning][] = [
  ['deep house', style('Deep House')],
  ['tech house', style('Tech House')],
  ['tropical house', style('Tropical House')],
  ['house', style('House', 'Deep House')],
  ['techno', style('Techno')],
  ['trance', style('Trance')],
  ["drum (?:and|&|n|’n’|'n') bass|dnb|d&b|drum & bass", style('Drum & Bass', 'Jungle')],
  ['jungle', style('Jungle')],
  ['dubstep', style('Dubstep')],
  ['future bass', style('Future Bass')],
  ['down-?tempo|trip-?hop|chill-?out', style('Downtempo')],
  ['vapou?rwave', style('Vaporwave')],
  ['synth-?wave|retro-?wave|80s|eighties', { styles: ['Electronic', 'Electro', 'Vaporwave'] }],
  ['disco', style('Disco')],
  ['electro', style('Electro')],
  ['electronica?|synths?|edm', style('Electronic')],
  ['ambient|drones?|atmospheric', style('Ambient')],
  ['lo-?fi|lofi beats', style('Lo-Fi')],
  ['hip-?hop|rap|boom bap', style('Hip-Hop/Rap')],
  ['trap', style('Trap')],
  ['r&b|rnb|r and b|soul|soulful|neo-?soul', style('R&B/Soul')],
  ['funk|funky|groovy', style('Funk')],
  ['jazz|jazzy|saxophone|sax', style('Jazz')],
  ['blues|bluesy', style('Blues')],
  ['classical|orchestral?|piano|strings|violin|cello', { styles: ['Classical', 'Soundtrack'] }],
  ['soundtracks?|cinematic|film scores?|movie', style('Soundtrack')],
  ['hyper-?pop', style('Hyperpop')],
  ['pop|poppy|catchy', style('Pop')],
  ['punk', style('Punk')],
  ['metal|metalcore', style('Metal')],
  ['rock|guitars?|grunge|shoegaze', style('Rock', 'Alternative')],
  ['indie|alternative|bedroom pop', style('Alternative')],
  ['acoustic|unplugged|campfire', style('Acoustic', 'Folk')],
  ['folk|singer-?songwriter', style('Folk', 'Acoustic')],
  ['country|americana', style('Country')],
  ['reggae|dub', style('Reggae')],
  ['dancehall', style('Dancehall')],
  ['latin|salsa|reggaeton|bossa(?: nova)?|cumbia', style('Latin')],
  ['afro-?beats?|afrobeat|world|african|qawwali|bollywood|desi', style('World')],
  ['gospel|worship|devotional|sufi', style('Devotional')],
  ['experimental|weird|strange|noise', style('Experimental')],

  ['calm(?:ing)?|peaceful|quiet|gentle|soothing|serene', { feelings: ['Peaceful', 'Tender'] }],
  [
    'relax(?:ed|ing)?|chill(?:ed)?|laid[- ]?back|mellow|easy(?:going)?|lazy',
    { feelings: ['Easygoing', 'Peaceful'] },
  ],
  [
    'sad|heart-?broken|heartbreak|crying|melanchol(?:y|ic)|lonely|blue',
    { feelings: ['Melancholy', 'Yearning'] },
  ],
  ['dark|moody|brooding|gloomy|haunting', { feelings: ['Brooding', 'Serious'] }],
  ['happy|joyful|cheerful|sunny|bright|feel-?good|uplifting', { feelings: ['Upbeat', 'Excited'] }],
  ['romantic|love|date(?: night)?', { feelings: ['Romantic', 'Tender', 'Sensual'] }],
  ['sexy|sensual', { feelings: ['Sensual'] }],
  ['nostalgic|nostalgia|memories|childhood|old times', { feelings: ['Sentimental', 'Yearning'] }],
  ['dreamy|dreamlike|floating|hazy', { feelings: ['Peaceful', 'Yearning'] }],
  ['angry|rage|furious|aggressive|heavy|brutal', { feelings: ['Aggressive', 'Fiery', 'Defiant'] }],
  ['gritty|dirty|raw', { feelings: ['Gritty'] }],
  [
    'confident|powerful|motivat(?:ed|ing|ion(?:al)?)|epic|strong|boss',
    { feelings: ['Empowering', 'Stirring', 'Fiery'] },
  ],
  [
    'energetic|energi[sz]ing|energy|hyped?|pumped|intense',
    { feelings: ['Energizing', 'Excited', 'Fiery'] },
  ],
  ['cool|smooth|stylish|classy|elegant', { feelings: ['Cool', 'Sophisticated'] }],
  ['wild|crazy|rowdy', { feelings: ['Rowdy', 'Excited'] }],

  ['very slow|really slow', { tempo: [50, 80] }],
  ['slow|slowly', { tempo: [55, 95] }],
  ['very fast|really fast', { tempo: [140, 185] }],
  ['fast|quick|up-?tempo', { tempo: [122, 180] }],
  ['mid-?tempo|medium', { tempo: [90, 122] }],

  [
    'focus(?:ing|ed)?|concentrat(?:e|ion|ing)|study(?:ing)?|homework|exams?|reading',
    scene(['Lo-Fi', 'Ambient', 'Classical'], ['Peaceful', 'Cool'], [60, 112]),
  ],
  [
    'cod(?:e|ing)|programming|deep work|working?|office',
    scene(
      ['Electronic', 'Lo-Fi', 'Ambient', 'Downtempo'],
      ['Cool', 'Peaceful', 'Sophisticated'],
      [70, 126],
    ),
  ],
  [
    'sleep(?:ing|y)?|bedtime|insomnia|fall asleep',
    scene(['Ambient', 'Classical'], ['Peaceful', 'Tender'], [40, 90]),
  ],
  [
    'meditat(?:e|ion|ing)|yoga|breath(?:e|ing)',
    scene(['Ambient', 'Devotional'], ['Peaceful'], [40, 95]),
  ],
  [
    'work-?out|gym|lifting|training|exercise',
    scene(
      ['Electronic', 'Hip-Hop/Rap', 'Trap', 'Techno'],
      ['Energizing', 'Fiery', 'Aggressive'],
      [118, 180],
    ),
  ],
  [
    'run(?:ning)?|jog(?:ging)?|cardio|cycling',
    scene(['Electronic', 'House', 'Drum & Bass'], ['Energizing', 'Upbeat'], [140, 180]),
  ],
  [
    'danc(?:e|ing)|club(?:bing)?|party|parties|weekend|friday night',
    scene(
      ['House', 'Disco', 'Tech House', 'Electronic'],
      ['Excited', 'Upbeat', 'Rowdy'],
      [110, 135],
    ),
  ],
  [
    'driv(?:e|ing)|road ?trip|highway|car',
    scene(['Electronic', 'Rock', 'Alternative'], ['Cool', 'Defiant', 'Energizing'], [88, 132]),
  ],
  [
    'rain(?:y|ing)?|storm(?:y)?|cloudy|grey|fog(?:gy)?',
    scene(['Lo-Fi', 'Ambient', 'Jazz'], ['Melancholy', 'Peaceful'], [60, 105]),
  ],
  [
    'late night|midnight|night(?:time)?|2 ?am|3 ?am|after dark|city lights',
    scene(['Electronic', 'Downtempo', 'R&B/Soul'], ['Cool', 'Brooding', 'Sensual'], [70, 122]),
  ],
  [
    'morning|sunrise|wak(?:e|ing) up|coffee|breakfast',
    scene(['Acoustic', 'Lo-Fi', 'Folk', 'Jazz'], ['Easygoing', 'Upbeat'], [75, 118]),
  ],
  [
    'sunset|golden hour|evening',
    scene(['Downtempo', 'Deep House', 'R&B/Soul'], ['Easygoing', 'Sentimental'], [80, 122]),
  ],
  [
    'summer|beach|sea(?:side)?|holiday|vacation|pool',
    scene(['Tropical House', 'Reggae', 'Latin', 'Pop'], ['Upbeat', 'Easygoing'], [90, 124]),
  ],
  [
    'winter|snow(?:y)?|cold',
    scene(['Ambient', 'Classical', 'Folk'], ['Peaceful', 'Melancholy'], [55, 105]),
  ],
  [
    'autumn|fall leaves',
    scene(['Folk', 'Acoustic', 'Jazz'], ['Sentimental', 'Easygoing'], [65, 110]),
  ],
  [
    'cook(?:ing)?|kitchen|dinner|guests',
    scene(['Jazz', 'Funk', 'R&B/Soul', 'Latin'], ['Easygoing', 'Cool', 'Upbeat'], [85, 122]),
  ],
  [
    'clean(?:ing)?|chores|tidying',
    scene(['Pop', 'Disco', 'Funk'], ['Upbeat', 'Energizing'], [105, 132]),
  ],
  [
    'walk(?:ing)?|stroll(?:ing)?|city',
    scene(['Hip-Hop/Rap', 'Alternative', 'Electronic'], ['Cool', 'Easygoing'], [85, 118]),
  ],
  [
    'gam(?:e|es|ing)',
    scene(['Electronic', 'Dubstep', 'Drum & Bass'], ['Energizing', 'Excited'], [110, 176]),
  ],
  [
    'space|stars|galaxy|universe',
    scene(['Ambient', 'Electronic'], ['Peaceful', 'Serious'], [50, 110]),
  ],
];
