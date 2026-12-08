// Update POSTS.json with the real X post addresses once the 4 quote posts
// are live on X, then commit the result. Usage:
//   node update-posts.mjs <url1> <url2> <url3> <url4>
// Each URL must be https://x.com/Audrey2ug/status/<digits> (twitter.com also
// accepted). All four must come from the one account @Audrey2ug, and each must
// be a different post. Run from the repository root.

import { writeFileSync } from 'node:fs';

const STATUS_RE = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,25})$/;
const EXPECTED_HANDLE = 'Audrey2ug';

const urls = process.argv.slice(2);
if (urls.length < 1 || urls.length > 4) {
  console.error('usage: node update-posts.mjs <url1> [url2 url3 url4]');
  process.exit(1);
}
const ids = new Set();
for (const url of urls) {
  const m = url.match(STATUS_RE);
  if (!m) {
    console.error(`not a valid X status address: ${url}`);
    process.exit(1);
  }
  if (m[2] !== EXPECTED_HANDLE) {
    console.error(`expected handle @${EXPECTED_HANDLE}, got @${m[2]}: ${url}`);
    process.exit(1);
  }
  if (ids.has(m[3])) {
    console.error(`duplicate post id: ${m[3]}`);
    process.exit(1);
  }
  ids.add(m[3]);
}
writeFileSync('POSTS.json', JSON.stringify({ posts: urls }, null, 2) + '\n');
console.log(`wrote POSTS.json with ${urls.length} post(s):`);
for (const url of urls) console.log(` - ${url}`);
console.log('Next: git add POSTS.json && git commit -m "Set real X post addresses" && git push');
