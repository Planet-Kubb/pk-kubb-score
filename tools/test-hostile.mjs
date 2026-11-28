// Long hostile lines: every reader here must take time in proportion to its
// input, never its square. A file is untrusted input: a program that opens a
// crafted game with the grammar, canonical.js or kubb.js must not freeze.
//
// Each case is about 200 KB on one line, built to make a backtracking
// expression go quadratic. Until edition 2026.11.1, kubb.js's header and
// player expressions took about 37 s on the 120 KB player header below, and
// its colon repair took about 90 s on a 120 KB token. Read in linear time,
// each case takes a few milliseconds. The bound is two seconds a case, far
// above linear on a slow runner and far below what quadratic would take.
import { parse } from '../site/assets/notation-parser.js';
import { canonicalize } from '../site/assets/canonical.js';
import { analyze, parseGame, playerNames } from '../site/assets/kubb.js';

const N = 200_000;
const BOUND_MS = 2000;
const spaces = ' '.repeat(N);
const turn = '\n\n1. 0I a:B';

const cases = {
  'spaces inside a player header': `[Team A Players "a${spaces}b"]${turn}`,
  'spaces before an unclosed (': `[Team A Players "a${spaces}(b"]${turn}`,
  'many players, each "x (y"': `[Team A Players "${'x (y, '.repeat(N / 6)}"]${turn}`,
  'parentheses in a player header': `[Team A Players "${'a ('.repeat(N / 3)}b)"]${turn}`,
  'spaces inside a header key': `[a${spaces}b]${turn}`,
  'spaces inside a header key, then a quote': `[a${spaces}"b${turn}`,
  'quotes in a header value': `[Event "${'" '.repeat(N / 2)}x${turn}`,
  'a header of only spaces': `[${spaces}"x"]${turn}`,
  'one long lowercase token': `1. 0I ${'a'.repeat(N)}_`,
  'one long mixed-case token': `1. 0I ${'aB'.repeat(N / 2)}_`,
  'one long inkast token': `1. ${'1I'.repeat(N / 2)}x`,
  'letters then a bad action': `1. ${'K'.repeat(N)}M`,
  'digits before a dot': `${'1'.repeat(N)}.x`,
  'spaces in a turn line': `1.${spaces}x`,
  'unclosed comments': `1. 0I ${'('.repeat(N)}`,
  'many comments': `1. 0I ${'()'.repeat(N / 2)}`,
  'colons': `1. ${'a:'.repeat(N / 2)}B`,
  'a long position line': `1. 0I a:B\n@a ${'4,1 '.repeat(N / 4)}`,
  'a long felled word': `1. 0I a:B\n*a ${'4,1+'.repeat(N / 4)}x`,
  'a long rule header': `[Opening "${'1-'.repeat(N / 2)}x"]${turn}`,
};

const readers = {
  'grammar (Game)': text => { try { parse(text); } catch {} },
  'grammar (CanonicalGame)': text => { try { parse(text, { startRule: 'CanonicalGame' }); } catch {} },
  'canonical.js': text => { try { canonicalize(text); } catch {} },
  'kubb.js analyze': text => analyze(text),
  'kubb.js playerNames': text => playerNames(parseGame(text).headers),
};

let failed = 0, slowest = 0;
for (const [name, text] of Object.entries(cases)) {
  for (const [reader, read] of Object.entries(readers)) {
    const t = performance.now();
    read(text);
    const ms = performance.now() - t;
    slowest = Math.max(slowest, ms);
    if (ms > BOUND_MS) {
      failed++;
      console.error(`hostile: ${reader} took ${Math.round(ms)} ms on ${name} (${text.length} characters)`);
    }
  }
}
if (failed) {
  console.error(`hostile: ${failed} readings over ${BOUND_MS} ms`);
  process.exit(1);
}
console.log(`hostile: ${Object.keys(cases).length} long lines read by ${Object.keys(readers).length} readers, slowest ${Math.round(slowest)} ms (bound ${BOUND_MS} ms)`);
