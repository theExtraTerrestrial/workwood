// npm test                    every file, side by side
// npm test -- wall themes     only these
// The longest files start first, so that none is left to run alone at the end. At most five run at once, which leaves
// room for another session's tests.
import fs from 'node:fs';
import path from 'node:path';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const FIRST = ['window', 'service', 'conversation', 'wall', 'themes', 'reading', 'phone', 'servers'];
const all = fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs')).map(f => f.slice(0, -9));
const want = process.argv.slice(2), odd = want.filter(n => !all.includes(n));
if (odd.length) { console.error(`No tests named ${odd.join(', ')}. There are: ${all.join(', ')}.`); process.exit(2); }
const rank = n => (FIRST.indexOf(n) + 1) || 99;
const files = (want.length ? all.filter(n => want.includes(n)) : all).sort((a, b) => rank(a) - rank(b)).map(n => path.join(dir, n + '.test.mjs'));
run({ files, concurrency: 5 }).on('test:fail', () => { process.exitCode = 1; }).compose(spec).pipe(process.stdout);
