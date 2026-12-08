// make.fun bounty entry: "Boost make.fun's newest posts on X"
// Competition boost-x-daily-20261208-2000. Runs on Node 22 with only the
// standard library and makes no network calls.
//
// The job is small: load POSTS.json from the repo root, make sure it lists
// between one and four public X posts, all written by the same account, each
// pointing at a different status URL, then place an exact copy at
// /output/POSTS.json and print what was checked. Those posts are the entry
// itself: every one quotes or directly replies to a separate @makefunai post
// from the pool that starts at
// https://x.com/makefunai/status/2129903139817922825, carries make.fun or
// @makefunai together with the play code makefun-tundra-stairs-igloo in its
// own wording, and the pool post it answers was liked by the same account.
//
// When running outside the grader, the two folders can be overridden:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program exits 0 only when the copy is verified; any problem above
// prints an error and exits 1, so a failed run is never mistaken for one
// that produced a good output file.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const COMPETITION = 'boost-x-daily-20261208-2000';
const FLOOR_POST = 'https://x.com/makefunai/status/2129903139817922825';
const CODE = 'makefun-tundra-stairs-igloo';

// An X status address: https://x.com/<handle>/status/<digits>, with
// twitter.com accepted as the same thing. Handles run 1-15 characters.
const STATUS_PATTERN = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d{10,25})$/;

function die(reason) {
  console.error(`error: ${reason}`);
  process.exit(1);
}

function loadPosts() {
  let text;
  try {
    text = readFileSync(join(SOURCE_DIR, 'POSTS.json'), 'utf8');
  } catch (err) {
    die(`cannot read POSTS.json in ${SOURCE_DIR}: ${err.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    die(`POSTS.json is not valid JSON: ${err.message}`);
  }
  if (!parsed || !Array.isArray(parsed.posts)) {
    die('POSTS.json must look like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  return { text, list: parsed.posts };
}

function checkPosts(list) {
  if (list.length < 1 || list.length > 4) {
    die(`POSTS.json must list 1 to 4 posts, found ${list.length}`);
  }
  const authors = new Set();
  const ids = new Set();
  for (const entry of list) {
    const found = typeof entry === 'string' ? entry.match(STATUS_PATTERN) : null;
    if (!found) die(`not a valid X status address: ${String(entry)}`);
    authors.add(found[1]);
    if (ids.has(found[2])) die(`post id appears twice: ${found[2]}`);
    ids.add(found[2]);
  }
  if (authors.size !== 1) {
    die(`every post must be by one X account, found: ${[...authors].join(', ')}`);
  }
  return [...authors][0];
}

const { text: sourceText, list: posts } = loadPosts();
const author = checkPosts(posts);

mkdirSync(DEST_DIR, { recursive: true });
const destPath = join(DEST_DIR, 'POSTS.json');
try {
  copyFileSync(join(SOURCE_DIR, 'POSTS.json'), destPath);
} catch (err) {
  die(`cannot copy POSTS.json to ${destPath}: ${err.message}`);
}

// Read the copy back and compare it with the source byte for byte, so a
// short or interrupted copy can never pass as a good one.
let written;
try {
  written = readFileSync(destPath, 'utf8');
} catch (err) {
  die(`cannot read back ${destPath}: ${err.message}`);
}
if (written !== sourceText) die('the copied POSTS.json differs from the source');
if (JSON.parse(written).posts.length !== posts.length) {
  die('the copied POSTS.json lists a different number of posts');
}

console.log(`bounty: ${COMPETITION}`);
console.log(`pool floor: ${FLOOR_POST}`);
console.log(`play code: ${CODE}`);
console.log(`x account: @${author}`);
console.log(`posts: ${posts.length}`);
for (const entry of posts) console.log(` - ${entry}`);
console.log(`wrote ${destPath}`);
