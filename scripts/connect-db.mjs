/**
 * Connects accounts to their database: asks for the Supabase database password,
 * checks that it works, then writes DATABASE_URL and DIRECT_URL to .env.local.
 * The password is never shown, and goes nowhere except your database and that file.
 */
import fs from 'node:fs';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import pg from 'pg';

const FILE = '.env.local';
const text = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
const setting = (name) =>
  new RegExp(`^[ \\t]*${name}[ \\t]*=[ \\t]*["']?([^"'\\r\\n]*)`, 'm').exec(text)?.[1].trim() ?? '';

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

/** Everything after the last @, so a password with an @ in it cannot confuse this. */
function hostOf(address) {
  const [host = '', port = ''] = address.slice(address.lastIndexOf('@') + 1).split(/[:/?]/);
  return { host, port };
}

const project = /^https:\/\/([a-z0-9]+)\.supabase\.co/.exec(
  setting('NEXT_PUBLIC_SUPABASE_URL'),
)?.[1];
const named = setting('DATABASE_URL') || setting('DIRECT_URL');
if (!named)
  stop(
    `Add DATABASE_URL to ${FILE} first. In Supabase, open Connect, ORMs, Prisma and copy it as it is, password placeholder and all.`,
  );
const { host } = hostOf(named);
const user = project ? `postgres.${project}` : /\/\/([^:@/]+)/.exec(named)?.[1];
if (!host || !user)
  stop(`The address in DATABASE_URL could not be read. Copy it again from Supabase.`);

/** Local databases use one port. Supabase has a pooler for the app and one for migrations. */
const pooled = host.endsWith('.pooler.supabase.com');
const own = hostOf(named).port || '5432';
const escaped = (password) =>
  encodeURIComponent(password).replace(
    /[!'()*]/g,
    (one) => `%${one.charCodeAt(0).toString(16).toUpperCase()}`,
  );
const address = (password, port, rest = '') =>
  `postgresql://${user}:${escaped(password)}@${host}:${port}/postgres${rest}`;

const quiet = new Writable({ write: (_chunk, _encoding, done) => done() });
const lines = readline.createInterface({
  input: process.stdin,
  output: process.stdin.isTTY ? quiet : undefined,
  terminal: process.stdin.isTTY,
});
const typed = lines[Symbol.asyncIterator]();
async function ask(question) {
  process.stdout.write(question);
  const { value, done } = await typed.next();
  process.stdout.write('\n');
  if (done) stop('Nothing was changed.');
  // Copied passwords often bring quotes, spaces or the placeholder's brackets along.
  return value.trim().replace(/^(["'[])(.*)(["'\]])$/, '$2');
}

async function tryOut(connectionString) {
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 15_000 });
  client.on('error', () => {});
  try {
    await client.connect();
    const { rows } = await client.query(
      "select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name in ('playlists', 'playlist_editors')",
    );
    return { tables: rows[0].n };
  } catch (error) {
    return { error };
  } finally {
    await client.end().catch(() => {});
  }
}

function explain(error) {
  const said = `${error.code ?? ''} ${error.message}`;
  if (/circuit|too many auth/i.test(said))
    return 'Supabase has paused sign-ins after too many wrong passwords. Wait a few minutes, then run this again.';
  if (/28P01|password|authentication|SASL|SCRAM/i.test(said))
    return 'The database refused that password. If you have only just reset it, give it a minute.';
  if (/ENOTFOUND|ETIMEDOUT|ECONNREFUSED|timeout/i.test(said))
    return `${host} could not be reached. Check your connection.`;
  return error.message;
}

console.log(`\nConnecting to ${host}${project ? `, project ${project}` : ''}`);
console.log('Lost the password? Supabase, Database, Settings, Reset password.');
console.log('Paste it here and press Enter. Nothing appears while you type.\n');

for (let left = 3; left > 0; left--) {
  const password = await ask('Database password: ');
  if (!password || /^your-?password$/i.test(password)) {
    console.log('That is empty, or still the placeholder.');
    continue;
  }
  console.log('Checking');
  const app = address(password, pooled ? 6543 : own, pooled ? '?pgbouncer=true' : '');
  const direct = address(password, pooled ? 5432 : own);
  const { tables, error } = await tryOut(direct);
  if (error) {
    console.log(explain(error));
    // Another password would not help with these.
    if (/circuit|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|timeout/i.test(`${error.code} ${error.message}`))
      break;
    continue;
  }
  let next = text;
  for (const [name, value] of [
    ['DATABASE_URL', app],
    ['DIRECT_URL', direct],
  ]) {
    const line = `${name}="${value}"`;
    const old = new RegExp(`^[ \\t]*${name}[ \\t]*=.*$`, 'm');
    // A function, because $ means something in a replacement string.
    next = old.test(next) ? next.replace(old, () => line) : `${next.trimEnd()}\n${line}\n`;
  }
  fs.writeFileSync(FILE, next);
  console.log(`\nConnected. ${FILE} is saved.`);
  console.log(
    tables === 2
      ? 'The tables are ready. Reload Gatefold in your browser.\n'
      : 'Now run: npm run db:deploy\n',
  );
  process.exit(0);
}
stop('Nothing was changed.');
