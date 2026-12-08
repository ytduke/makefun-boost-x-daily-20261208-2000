// Entry program for the make.fun bounty "Boost make.fun's newest posts on X"
// (boost-x-daily-20261208-2000). Node 22, standard library only, no network.
//
// What it does: reads POSTS.json from the repository root, checks that it names
// 1 to 4 public posts, all from one X account, each as an x.com / twitter.com
// status address, then copies it to /output/POSTS.json and prints a short
// summary. The posts themselves are the entry: each one quotes, or replies
// directly to, a different post of @makefunai from the pool floor
// https://x.com/makefunai/status/2129903139817922825 on, carries make.fun or
// @makefunai plus our play code makefun-tundra-stairs-igloo in its own words,
// and the pool post it answers is liked by the same X account.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const PLAY_CODE = 'makefun-tundra-stairs-igloo';
const POOL_FLOOR = 'https://x.com/makefunai/status/2129903139817922825';
const BOUNTY = 'boost-x-daily-20261208-2000';

const STATUS_RE = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,25})$/;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${err.message}`);
}

let data;
try {
  data = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (!data || !Array.isArray(data.posts)) {
  fail('POSTS.json must be an object of the form {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
}
if (data.posts.length < 1 || data.posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${data.posts.length}`);
}

const handles = new Set();
const seen = new Set();
for (const url of data.posts) {
  const m = typeof url === 'string' ? url.match(STATUS_RE) : null;
  if (!m) fail(`not a valid X status address: ${String(url)}`);
  handles.add(m[2]);
  if (seen.has(m[3])) fail(`duplicate post id: ${m[3]}`);
  seen.add(m[3]);
}
if (handles.size !== 1) {
  fail(`all posts must come from one X account, found: ${[...handles].join(', ')}`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`could not copy POSTS.json to ${OUTPUT_DIR}: ${err.message}`);
}

// Second pass: verify the copy we just wrote matches the input exactly,
// so a truncated or failed copy never looks like a success.
let copied;
try {
  copied = readFileSync(join(OUTPUT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not read back ${join(OUTPUT_DIR, 'POSTS.json')}: ${err.message}`);
}
if (copied !== raw) {
  fail('copied POSTS.json does not match the input');
}
const copiedData = JSON.parse(copied);
if (copiedData.posts.length !== data.posts.length) {
  fail('copied POSTS.json has a different post count');
}

console.log(`bounty: ${BOUNTY}`);
console.log(`pool floor: ${POOL_FLOOR}`);
console.log(`play code: ${PLAY_CODE}`);
console.log(`x account: @${[...handles][0]}`);
console.log(`posts: ${data.posts.length}`);
for (const url of data.posts) console.log(` - ${url}`);
console.log(`wrote ${join(OUTPUT_DIR, 'POSTS.json')}`);
