import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.STAND_IN_PORT ?? 4010);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const COVERS = process.env.STAND_IN_COVERS ?? path.resolve(import.meta.dirname, '../public/covers');
const PICTURES = fs.readdirSync(COVERS).sort();
const picture = (at) => fs.readFileSync(path.join(COVERS, PICTURES[at % PICTURES.length]));

const ARTISTS = [
  ['ar1', 'Halden Row', 'haldenrow', 'Bergen, Norway'],
  ['ar2', 'Mira Oduya', 'miraoduya', 'Lagos, Nigeria'],
  ['ar3', 'Slow Harbour', 'slowharbour', 'Halifax, Canada'],
  ['ar4', 'Tenfold', 'tenfold', 'Leeds, England'],
  ['ar5', 'Yuki Aramaki', 'yukiaramaki', 'Sapporo, Japan'],
  ['ar6', 'The Paper Lanterns', 'paperlanterns', 'Tucson, Arizona'],
];
const ALBUMS = [
  [
    'al1',
    'Contour Lines',
    0,
    [
      'Ridge',
      'Low Cloud',
      'Survey Point',
      'A Map of Rain',
      'Tarn',
      'Descent by Lamplight',
      'Cairn',
      'Last Bus Down',
    ],
  ],
  [
    'al2',
    'Sun Through Blinds',
    1,
    ['Half Past Noon', 'Ceiling Fan', 'Kerosene', 'Lagoon Road', 'Generator Hum', 'Night Market'],
  ],
  [
    'al3',
    'Measured Heat',
    3,
    ['Ember', 'Switchgear', 'Kiln', 'Eighty Degrees', 'Pressure Drop', 'Flue'],
  ],
  [
    'al4',
    'Static on the Water',
    2,
    [
      'Foghorn Study',
      'Buoy',
      'Two Tides',
      'Weather Report',
      'Dead Reckoning',
      'Harbour Lights Off',
    ],
  ],
  [
    'al5',
    'Pink Hours',
    4,
    ['First Train', 'Steam', 'Snow on Vinyl Seats', 'Platform Nine', 'Thaw'],
  ],
  [
    'al6',
    'Organ Pipe',
    5,
    ['Saguaro', 'Motel Pool', 'Long Shadows', 'Dry Lightning', 'Border Radio'],
  ],
  ['al7', 'Primary Shapes', 3, ['Blue Oblong', 'Red Square', 'Black Circle']],
  ['al8', 'Perseid', 4, ['Before Midnight', 'Radiant', 'Seventeen Per Hour', 'Trail', 'Dew Point']],
  ['al9', 'Headlamp', 0, ['Tunnel', 'Hairpin', 'Verge', 'Reflectors']],
  ['al10', 'Timetable', 2, ['Departures', 'Request Stop', 'Sidings', 'All Change']],
  ['al11', 'Turning', 1, ['Pivot', 'Quarter Turn', 'Wax', 'Unwind']],
  ['al12', 'Moss Atlas', 5, ['Understorey', 'North Side', 'Spore Print', 'Fern Gully']],
];
const GENRES = [
  'Ambient',
  'R&B/Soul',
  'Techno',
  'Electronic',
  'Lo-Fi',
  'Folk',
  'House',
  'Ambient',
  'Techno',
  'Jazz',
  'R&B/Soul',
  'Folk',
];
const MOODS = ['Peaceful', 'Cool', 'Energizing', 'Melancholy', 'Easygoing', 'Sentimental'];
const KEYS = ['D minor', 'A major', 'F# minor', 'C major', 'E minor'];

const art = (n) => {
  const url = `${ORIGIN}/art/${String(n).padStart(2, '0')}.webp`;
  return { '150x150': url, '480x480': url, '1000x1000': url, mirrors: [] };
};
const user = (i) => {
  const [id, name, handle, location] = ARTISTS[i];
  return {
    id,
    name,
    handle,
    location,
    is_verified: i % 2 === 0,
    is_deactivated: false,
    follower_count: 1840 * (i + 2),
    bio: `${name} makes records at home and plays them wherever there is a socket.`,
    website: `https://example.test/${handle}`,
    profile_picture: art(((i * 5) % 12) + 1),
    cover_photo: { '640x': art(i + 4)['480x480'], '2000x': art(i + 4)['480x480'], mirrors: [] },
  };
};
let n = 0;
const tracks = ALBUMS.flatMap(([albumId, , artist, names], a) =>
  names.map((title, t) => {
    n += 1;
    return {
      id: `t${n}`,
      title,
      user: user(artist),
      albumId,
      duration: 142 + ((n * 37) % 190),
      genre: GENRES[a],
      mood: MOODS[n % MOODS.length],
      bpm: 72 + ((n * 11) % 70),
      musical_key: KEYS[n % KEYS.length],
      play_count: 84210 - n * 1290,
      release_date: `2026-${String(12 - (a % 11)).padStart(2, '0')}-0${(t % 8) + 1}T00:00:00Z`,
      license: n % 4 === 0 ? 'Attribution-NonCommercial CC BY-NC' : null,
      permalink: `/${ARTISTS[artist][2]}/${title.toLowerCase().replace(/\W+/g, '-')}`,
      artwork: art(a + 1),
      is_streamable: true,
      is_stream_gated: title === 'Pressure Drop',
      is_unlisted: false,
      is_delete: false,
      access: { stream: title !== 'Pressure Drop' },
    };
  }),
);
const albums = ALBUMS.map(([id, title, artist, names], a) => ({
  id,
  playlist_name: title,
  is_album: true,
  is_private: false,
  is_delete: false,
  is_stream_gated: false,
  user: user(artist),
  artwork: art(a + 1),
  track_count: names.length,
  permalink: `/${ARTISTS[artist][2]}/album/${title.toLowerCase().replace(/\W+/g, '-')}`,
  release_date: `2026-${String(12 - (a % 11)).padStart(2, '0')}-04T00:00:00Z`,
  description: `${title} was recorded over one winter with two microphones and a borrowed desk. Every take on it is a first or second take.`,
}));

const ARCHIVE = [
  [
    'tape-lanterns-1994-07-02',
    'The Paper Lanterns',
    '1994-07-02',
    'Club Congress',
    'Tucson, AZ',
    'etree',
    null,
    ['Tuning', 'Long Shadows', 'Motel Pool', 'Border Radio'],
  ],
  [
    'tape-lanterns-1996-10-19',
    'The Paper Lanterns',
    '1996-10-19',
    'The Great American Music Hall',
    'San Francisco, CA',
    'etree',
    null,
    ['Saguaro', 'Dry Lightning', 'Encore Break'],
  ],
  [
    'tape-orbital-1979-05-11',
    'Orchard Street Band',
    '1979-05-11',
    'Barnaby Hall',
    'Ithaca, NY',
    'etree',
    null,
    ['Opening Jam', 'Apple Cart', 'Drums', 'Goodnight Ithaca'],
  ],
  [
    'tape-orchard-1977-08-30',
    'Orchard Street Band',
    '1977-08-30',
    'Red Barn Amphitheatre',
    'Louisville, KY',
    'etree',
    null,
    ['Second Set Opener', 'River Song'],
  ],
  [
    'tape-fen-2008-06-14',
    'Fen Colley',
    '2008-06-14',
    'Meadow Stage',
    'Manchester, TN',
    'etree',
    null,
    ['Bicycle', 'Kitchen Floor'],
  ],
  [
    'tape-fen-2011-02-03',
    'Fen Colley',
    '2011-02-03',
    'The Tabernacle',
    'Atlanta, GA',
    'etree',
    null,
    ['Intro', 'Low Ceiling'],
  ],
  [
    'nl-011-felt',
    'Marta Vint',
    '2012-03-21',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by-nc-sa/4.0/',
    ['Felt I', 'Felt II', 'Felt III'],
  ],
  [
    'nl-024-cellar',
    'Cellar Door Ensemble',
    '2009-11-02',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by/3.0/',
    ['Stairs', 'Coal', 'Single Bulb'],
  ],
  [
    'nl-031-pylon',
    'Pylon Choir',
    '2014-02-14',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by-nc-nd/3.0/',
    ['Hum', 'Insulator'],
  ],
  [
    'nl-032-salt',
    'Dorota Maj',
    '2010-06-01',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/publicdomain/mark/1.0/',
    ['Salt Road', 'Causeway'],
  ],
  [
    'nl-040-relay',
    'Relay Station',
    '2016-09-09',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by-sa/3.0/',
    ['Handshake', 'Carrier Wave'],
  ],
  [
    'nl-044-quarry',
    'Quarry Bank',
    '2011-05-27',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by-nc-sa/3.0/',
    ['Limestone', 'Blast Warning'],
  ],
  [
    'nl-052-attic',
    'Attic Tapes',
    '2013-12-12',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by-nc/3.0/',
    ['Box One', 'Box Two'],
  ],
  [
    'nl-058-ferry',
    'Ferry Timetable',
    '2015-04-18',
    null,
    null,
    'netlabels',
    'http://creativecommons.org/licenses/by/4.0/',
    ['Outbound', 'Return'],
  ],
];
const TITLES = {
  'nl-011-felt': 'Felt Pieces',
  'nl-024-cellar': 'Single Bulb',
  'nl-031-pylon': 'Songs for Substations',
  'nl-032-salt': 'Causeway',
  'nl-040-relay': 'Handshake EP',
  'nl-044-quarry': 'Blast Warning',
  'nl-052-attic': 'Box Set',
  'nl-058-ferry': 'Crossings',
};
const doc = ([identifier, creator, date, venue, coverage, collection, licenseurl]) => ({
  identifier,
  creator,
  date: `${date}T00:00:00Z`,
  collection: [collection],
  title: TITLES[identifier] ?? `${creator} Live at ${venue} on ${date}`,
  ...(venue && { venue, coverage }),
  ...(licenseurl && { licenseurl }),
});

const SHOWS = [
  [501, 'The Quiet Machine', 'Ines Falk', 'Technology', 'episodic', 26],
  [502, 'Salt and Iron', 'Tomas Reed', 'History', 'serial', 8],
  [503, 'Small Hours Radio', 'Nia Okafor', 'Society', 'episodic', 12],
  [504, 'How Bridges Fail', 'The Structures Desk', 'Science', 'episodic', 5],
  [505, 'Two Left Feet', 'Marlo and Jude', 'Comedy', 'episodic', 9],
  [506, 'Kitchen Table Money', 'Priya Nand', 'Business', 'episodic', 7],
  [507, 'Night Bus Stories', 'Elin Vik', 'Fiction', 'serial', 6],
  [508, 'Field Notes', 'Harbour Audio', 'Science', 'episodic', 11],
];
const SUBJECTS = [
  'Why old lifts are safer than new ones',
  'The sound a server room makes',
  'A clock that has never been right',
  'What the ferry captain knew',
  'Letters nobody collected',
  'The longest shift',
  'A town built for one factory',
  'Listening to concrete',
];
const SPOKEN = [
  ['Ines Falk', 'You can hear it before you see it.'],
  ['Ines Falk', 'A low hum, about the height of your knees.'],
  ['Tomas Reed', 'People think it is the building.'],
  ['Tomas Reed', 'It is the lift motor, resting between floors.'],
  ['Ines Falk', 'How long has it been running?'],
  ['Tomas Reed', 'Since the week the roof went on.'],
  ['Ines Falk', 'And nobody has ever switched it off?'],
  ['Tomas Reed', 'Once. The whole street came out to ask what was wrong.'],
  ['Ines Falk', 'So the quiet was the strange part.'],
  ['Tomas Reed', 'It always is.'],
];
const show = ([id, title, author, category, itunesType, episodeCount], i) => ({
  id,
  title,
  author,
  itunesType,
  episodeCount,
  description: `${title} is a weekly look at things most people walk past. ${author} talks to the people who keep them going, and stays long enough to hear the real answer. Each season follows one subject from its first plan to its last day.`,
  link: `https://example.test/show/${id}`,
  artwork: `${ORIGIN}/art/${String(((i * 7) % 12) + 1).padStart(2, '0')}.webp`,
  categories: { [i + 1]: category },
});
const episodesOf = (row) =>
  Array.from({ length: row[5] }, (_, i) => {
    const number = row[5] - i;
    return {
      id: row[0] * 100 + number,
      feedId: row[0],
      feedTitle: row[1],
      title: `${number}. ${SUBJECTS[(number + row[0]) % SUBJECTS.length]}`,
      description: `<p>This week we go and find out. With thanks to everyone who stayed late to talk to us.</p>`,
      datePublished: Math.floor(Date.now() / 1000) - i * 6 * 86_400 - (row[0] % 7) * 3600,
      enclosureUrl: `${ORIGIN}/episode/${row[0] * 100 + number}.wav`,
      enclosureType: 'audio/wav',
      duration: SECONDS,
      link: `https://example.test/show/${row[0]}/${number}`,
      ...(row[0] === 501 && {
        transcripts: [{ url: `${ORIGIN}/transcript.vtt`, type: 'text/vtt' }],
      }),
    };
  });
function answerPodcasts(request, route, q, json) {
  const { 'x-auth-key': key, 'x-auth-date': date, authorization } = request.headers;
  const signed = crypto.createHash('sha1').update(`stand-in${'pod$secret'}${date}`).digest('hex');
  if (key !== 'stand-in' || authorization !== signed) return json({ status: 'false' }, 401);
  const ids = (q.get('id') ?? '').split(',').map(Number);
  const max = Number(q.get('max') ?? 10);
  if (route === '/podcasts/byfeedid') {
    const at = SHOWS.findIndex((row) => row[0] === ids[0]);
    return json({ status: 'true', feed: at < 0 ? [] : show(SHOWS[at], at) });
  }
  if (route === '/podcasts/trending') {
    const wanted = q.get('cat')?.split(',');
    const feeds = SHOWS.map(show).filter(
      (one) => !wanted || wanted.some((name) => Object.values(one.categories).includes(name)),
    );
    return json({ status: 'true', feeds: feeds.slice(0, max) });
  }
  if (route === '/search/byterm')
    return json({
      status: 'true',
      feeds: SHOWS.map(show)
        .filter((one) => matches(q.get('q') ?? '', one.title, one.author))
        .slice(0, max),
    });
  const rows = SHOWS.filter((row) => ids.includes(row[0]));
  if (route === '/episodes/byfeedid')
    return json({
      status: 'true',
      items: rows
        .flatMap(episodesOf)
        .filter((one) => one.datePublished >= Number(q.get('since') ?? 0))
        .sort((a, b) => b.datePublished - a.datePublished)
        .slice(0, max),
    });
  if (route === '/episodes/byid')
    return json({
      status: 'true',
      episode: SHOWS.flatMap(episodesOf).find((one) => one.id === ids[0]) ?? [],
    });
  return json({ status: 'false' }, 400);
}

const SECONDS = Number(process.env.STAND_IN_SECONDS ?? 60);
const RATE = 8000;
const sounds = new Map();
function sound(id) {
  if (!sounds.has(id)) {
    const root = 110 * 2 ** (([...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 12) / 12);
    const data = Buffer.alloc(RATE * SECONDS);
    for (let i = 0; i < data.length; i++) {
      const t = i / RATE;
      const pulse = 0.55 + 0.45 * Math.sin(t * 2 * Math.PI * 1.5) ** 2;
      const v = [1, 1.5, 2, 2.5].reduce(
        (sum, k, j) => sum + Math.sin(2 * Math.PI * root * k * t) / (j + 1.6),
        0,
      );
      data[i] = 128 + Math.round(v * 26 * pulse);
    }
    const head = Buffer.alloc(44);
    head.write('RIFF', 0);
    head.writeUInt32LE(36 + data.length, 4);
    head.write('WAVEfmt ', 8);
    head.writeUInt32LE(16, 16);
    head.writeUInt16LE(1, 20);
    head.writeUInt16LE(1, 22);
    head.writeUInt32LE(RATE, 24);
    head.writeUInt32LE(RATE, 28);
    head.writeUInt16LE(1, 32);
    head.writeUInt16LE(8, 34);
    head.write('data', 36);
    head.writeUInt32LE(data.length, 40);
    sounds.set(id, Buffer.concat([head, data]));
  }
  return sounds.get(id);
}

function sendAudio(request, response, id, { open = true, whole = true } = {}) {
  const body = sound(id);
  const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
  const headers = {
    'content-type': 'audio/wav',
    'accept-ranges': 'bytes',
    ...(open && { 'access-control-allow-origin': '*' }),
  };
  if (!range && !whole) {
    response.writeHead(200, { ...headers, 'content-length': body.length });
    return response.write(body.subarray(0, body.length / 2));
  }
  if (!range)
    return response.writeHead(200, { ...headers, 'content-length': body.length }).end(body);
  const from = Number(range[1]);
  const to = range[2] ? Number(range[2]) : body.length - 1;
  response
    .writeHead(206, {
      ...headers,
      'content-range': `bytes ${from}-${to}/${body.length}`,
      'content-length': to - from + 1,
    })
    .end(body.subarray(from, to + 1));
}

const matches = (query, ...values) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => values.some((value) => value.toLowerCase().includes(word)));
};
let down = false;

const PASSWORD = 'correct-horse';
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
function userFor(email, name) {
  const hash = crypto.createHash('sha256').update(email).digest('hex');
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  return {
    id,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    app_metadata: { provider: 'email' },
    user_metadata: { display_name: name ?? email.split('@')[0] },
    created_at: '2026-12-01T00:00:00Z',
  };
}
function sessionFor(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const claims = { ...user, sub: user.id, iat: exp - 3600, exp };
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.${encode('stand-in')}`;
  return {
    access_token: token,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: exp,
    refresh_token: crypto.randomUUID(),
    user,
  };
}
async function answerAuth(request, route, json) {
  if (route === '/user') {
    const [, claims] = (request.headers.authorization ?? '').split('.');
    if (!claims) return json({ error_code: 'no_authorization', msg: 'No token' }, 401);
    const { email, user_metadata } = JSON.parse(Buffer.from(claims, 'base64url').toString());
    return json(userFor(email, user_metadata.display_name));
  }
  if (route === '/logout') return json({});
  let text = '';
  for await (const chunk of request) text += chunk;
  const { email, password, data } = JSON.parse(text || '{}');
  if (route === '/token') {
    if (password !== PASSWORD)
      return json({ error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    return json(sessionFor(userFor(email)));
  }
  if (route === '/signup') {
    const user = userFor(email, data?.display_name);
    return json(email.includes('confirm') ? user : sessionFor(user));
  }
  return json({ msg: 'unknown route' }, 404);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, ORIGIN);
  const { pathname: p, searchParams: q } = url;
  const json = (value, status = 200) =>
    response
      .writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*' })
      .end(JSON.stringify(value));
  const data = (value) => json({ data: value });
  const limit = Number(q.get('limit') ?? 50);
  let m;

  if (p === '/health') return json({ ok: true });
  if (p === '/control') {
    down = q.get('audius') === 'down';
    return json({ down });
  }
  if ((m = /^\/art\/(\d\d)\.webp$/.exec(p))) {
    return response
      .writeHead(200, { 'content-type': 'image/webp', 'access-control-allow-origin': '*' })
      .end(picture(Number(m[1])));
  }

  if (p.startsWith('/podcasts/'))
    return answerPodcasts(request, p.slice('/podcasts'.length), q, json);
  if (p === '/transcript.vtt')
    return response
      .writeHead(200, { 'content-type': 'text/vtt' })
      .end(
        `WEBVTT\n\n${SPOKEN.map(
          ([who, said], i) =>
            `00:00:${String(i * 4).padStart(2, '0')}.000 --> 00:00:${String(i * 4 + 4).padStart(2, '0')}.000\n<v ${who}>${said}`,
        ).join('\n\n')}\n`,
      );
  if ((m = /^\/episode\/(\d+)\.wav$/.exec(p)))
    return sendAudio(request, response, m[1], { open: !m[1].startsWith('505') });

  if (p === '/ai/chat') {
    const content = JSON.stringify({ styles: ['Electronic', 'Ambient'], voices: false });
    return json({ choices: [{ message: { content } }] });
  }

  if (p.startsWith('/supabase/auth/v1/'))
    return answerAuth(request, p.slice('/supabase/auth/v1'.length), json);

  if (p.startsWith('/audius/')) {
    const route = p.slice('/audius'.length);
    if (down) return json({ error: 'down for the test' }, 503);
    if ((m = /^\/tracks\/([^/]+)\/stream$/.exec(route))) {
      const track = tracks.find((t) => t.id === m[1]);
      if (!track || track.is_stream_gated || track.title === 'Kiln')
        return json({ error: 'no access' }, 403);
      return sendAudio(request, response, m[1]);
    }
    if (route === '/tracks/trending')
      return data(
        [...tracks]
          .sort((a, b) => (Number(b.id.slice(1)) % 7) - (Number(a.id.slice(1)) % 7))
          .slice(0, limit),
      );
    if (route === '/tracks/search') {
      const query = q.get('query') ?? '';
      const genres = q.getAll('genre');
      const moods = q.getAll('mood');
      let found = tracks.filter((t) =>
        matches(query, t.title, t.user.name, albums.find((a) => a.id === t.albumId).playlist_name),
      );
      if (!query)
        found = found.filter(
          (t) =>
            !genres.length || genres.includes(t.genre) || (moods.length && moods.includes(t.mood)),
        );
      else
        found = found.filter(
          (t) =>
            (!genres.length || genres.includes(t.genre)) &&
            (!moods.length || moods.includes(t.mood)),
        );
      if (q.get('sort_method') === 'recent') found = [...found].reverse();
      return data(found.slice(0, limit));
    }
    if (route === '/tracks')
      return data(
        q
          .getAll('id')
          .map((id) => tracks.find((t) => t.id === id))
          .filter(Boolean),
      );
    if (route === '/playlists/trending') return data(albums.slice(0, limit));
    if (route === '/playlists/search')
      return data(
        albums
          .filter((a) => matches(q.get('query') ?? '', a.playlist_name, a.user.name))
          .slice(0, limit),
      );
    if (route === '/playlists')
      return data(
        q
          .getAll('id')
          .map((id) => albums.find((a) => a.id === id))
          .filter(Boolean),
      );
    if ((m = /^\/playlists\/([^/]+)\/tracks$/.exec(route)))
      return data(tracks.filter((t) => t.albumId === m[1]));
    if ((m = /^\/playlists\/([^/]+)$/.exec(route)))
      return data(albums.filter((a) => a.id === m[1]));
    if (route === '/users/search')
      return data(
        ARTISTS.map((_, i) => user(i))
          .filter((u) => matches(q.get('query') ?? '', u.name))
          .slice(0, limit),
      );
    if (route === '/users')
      return data(
        q
          .getAll('id')
          .map((id) => ARTISTS.findIndex((a) => a[0] === id))
          .filter((i) => i >= 0)
          .map(user),
      );
    if ((m = /^\/users\/([^/]+)(\/\w+)?$/.exec(route))) {
      const i = ARTISTS.findIndex((a) => a[0] === m[1]);
      if (i < 0) return json({ code: 404 }, 404);
      if (m[2] === '/tracks') return data(tracks.filter((t) => t.user.id === m[1]).slice(0, limit));
      if (m[2] === '/albums') return data(albums.filter((a) => a.user.id === m[1]));
      if (m[2] === '/related')
        return data(
          ARTISTS.map((_, j) => user(j))
            .filter((u) => u.id !== m[1])
            .slice(0, limit),
        );
      return data(user(i));
    }
    return json({ error: 'unknown route' }, 404);
  }

  if (p === '/archive/advancedsearch.php') {
    const query = q.get('q') ?? '';
    const tapes = query.includes('collection:etree');
    let docs = ARCHIVE.filter((item) =>
      query.includes('identifier:')
        ? query.includes(`"${item[0]}"`)
        : tapes
          ? item[5] === 'etree'
          : item[5] === 'netlabels',
    );
    const creator = /creator:"([^"]+)"/.exec(query)?.[1];
    const terms = /title:\(([^)]+)\)/.exec(query)?.[1]?.split(' AND ').join(' ');
    if (creator) docs = docs.filter((item) => item[1] === creator);
    if (terms)
      docs = docs.filter((item) => matches(terms, item[1], TITLES[item[0]] ?? '', item[3] ?? ''));
    return json({
      response: {
        numFound: docs.length,
        docs: docs.slice(0, Number(q.get('rows') ?? 10)).map(doc),
      },
    });
  }
  if ((m = /^\/archive\/metadata\/(.+)$/.exec(p))) {
    const item = ARCHIVE.find(([id]) => id === decodeURIComponent(m[1]));
    if (!item) return json({});
    return json({
      metadata: {
        ...doc(item),
        subject: 'live concert; tape',
        description: `<p>${item[5] === 'etree' ? 'Audience recording. Source: two condenser microphones, twelve feet up.' : 'Released on a small label run from a spare room.'}</p>`,
      },
      files: [
        ...item[7].map((title, i) => ({
          name: `0${i + 1} ${title}.mp3`,
          format: 'VBR MP3',
          title,
          track: `${i + 1}/${item[7].length}`,
          length: i % 2 ? `${200 + i * 31}.4` : `0${3 + i}:12`,
        })),
        { name: 'cover.jpg', format: 'JPEG' },
      ],
    });
  }
  if ((m = /^\/archive\/download\/(.+)$/.exec(p)))
    return sendAudio(request, response, decodeURIComponent(m[1]), {
      whole: !m[1].includes('Single%20Bulb'),
    });
  if ((m = /^\/archive\/services\/img\/(.+)$/.exec(p))) {
    const at = ARCHIVE.findIndex(([id]) => id === decodeURIComponent(m[1]));
    return response.writeHead(200, { 'content-type': 'image/webp' }).end(picture(at + 13));
  }
  return json({ error: 'unknown route' }, 404);
});

const topics = new Map();
function frame(text) {
  const body = Buffer.from(text);
  const head =
    body.length < 126
      ? Buffer.from([0x81, body.length])
      : body.length < 65_536
        ? Buffer.from([0x81, 126, body.length >> 8, body.length & 255])
        : Buffer.concat([Buffer.from([0x81, 127]), Buffer.alloc(8)]);
  if (body.length >= 65_536) head.writeBigUInt64BE(BigInt(body.length), 2);
  return Buffer.concat([head, body]);
}
function unframe(buffer) {
  if (buffer.length < 6) return null;
  let size = buffer[1] & 127;
  let at = 2;
  if (size === 126) [size, at] = [buffer.readUInt16BE(2), 4];
  else if (size === 127) [size, at] = [Number(buffer.readBigUInt64BE(2)), 10];
  if (buffer.length < at + 4 + size) return null;
  const mask = buffer.subarray(at, at + 4);
  const data = Buffer.from(buffer.subarray(at + 4, at + 4 + size));
  for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
  return { opcode: buffer[0] & 15, data, rest: buffer.subarray(at + 4 + size) };
}
function readPush(data) {
  const sizes = [...data.subarray(1, 6)];
  let at = 7;
  const [joinRef, ref, topic, event] = sizes.map((size) => data.toString('utf8', at, (at += size)));
  return [
    joinRef,
    ref,
    topic,
    'broadcast',
    { event, payload: JSON.parse(data.toString('utf8', at)) },
  ];
}
server.on('upgrade', (request, socket) => {
  const accept = crypto
    .createHash('sha1')
    .update(`${request.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
    .digest('base64');
  socket.write(
    `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
  );
  const joined = new Map();
  const say = (message) => socket.writable && socket.write(frame(JSON.stringify(message)));
  const everyone = (topic) => topics.get(topic) ?? topics.set(topic, new Map()).get(topic);
  const metas = (one) => ({ metas: [{ phx_ref: one.ref, ...one.meta }] });
  const tell = (topic, joins, leaves) => {
    for (const { say } of everyone(topic).values())
      say([null, null, topic, 'presence_diff', { joins, leaves }]);
  };
  const leave = (topic) => {
    const one = everyone(topic).get(socket);
    everyone(topic).delete(socket);
    joined.delete(topic);
    if (one?.meta) tell(topic, {}, { [one.key]: metas(one) });
  };
  const hear = ([joinRef, ref, topic, event, payload]) => {
    const ok = (response = {}) =>
      say([joinRef, ref, topic, 'phx_reply', { status: 'ok', response }]);
    if (event === 'heartbeat') return ok();
    if (event === 'phx_join') {
      joined.set(topic, true);
      everyone(topic).set(socket, {
        say,
        key: payload.config.presence.key,
        ref: crypto.randomUUID(),
      });
      ok({ postgres_changes: [] });
      const here = [...everyone(topic).values()].filter((one) => one.meta);
      return say([
        joinRef,
        null,
        topic,
        'presence_state',
        Object.fromEntries(here.map((one) => [one.key, metas(one)])),
      ]);
    }
    if (event === 'phx_leave') {
      leave(topic);
      return ok();
    }
    if (event === 'presence' && payload.event === 'track') {
      const one = everyone(topic).get(socket);
      if (!one) return;
      one.meta = payload.payload;
      ok();
      return tell(topic, { [one.key]: metas(one) }, {});
    }
    if (event === 'broadcast')
      for (const [other, one] of everyone(topic))
        if (other !== socket)
          one.say([
            null,
            null,
            topic,
            'broadcast',
            { type: 'broadcast', event: payload.event, payload: payload.payload },
          ]);
  };
  let waiting = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    waiting = Buffer.concat([waiting, chunk]);
    for (let part = unframe(waiting); part; part = unframe(waiting)) {
      waiting = part.rest;
      if (part.opcode === 8) return socket.end();
      if (part.opcode === 1) hear(JSON.parse(part.data.toString()));
      if (part.opcode === 2) hear(readPush(part.data));
    }
  });
  const close = () => [...joined.keys()].forEach(leave);
  socket.on('close', close);
  socket.on('error', close);
});

server.listen(PORT, '127.0.0.1', () => console.log(`Stand-in providers on ${ORIGIN}`));
