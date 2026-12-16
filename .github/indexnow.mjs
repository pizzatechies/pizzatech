#!/usr/bin/env node
// Tells search engines (Bing, Yandex, Seznam, Naver… through IndexNow)
// which pages of the site changed, so they are recrawled within hours.
//
//   node .github/indexnow.mjs <before-sha> <after-sha>   pages changed between two commits
//   node .github/indexnow.mjs --all                      every page in sitemap.xml
//   add --dry-run to print the list without sending it
//
// The key below must match the file <key>.txt at the site root.
// Pages are the URLs listed in sitemap.xml; a changed file belongs to the
// deepest page whose folder holds it (os/os.js → /os/). A page that was
// taken out of the sitemap is sent too, so engines drop it.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SITE = 'https://pizzatechnologies.dpdns.org/';
const KEY = 'ef72514881caef073ba6ba1f937a7ce8';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const all = args.includes('--all');
const [before, after] = args.filter((a) => !a.startsWith('--'));

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim()).filter((u) => u.startsWith(SITE));
const sitemapAt = (rev) => {
  try { return locs(git('show', `${rev}:sitemap.xml`)); } catch { return []; }
};

function changedUrls() {
  const now = locs(readFileSync('sitemap.xml', 'utf8'));
  if (all || !before || /^0+$/.test(before)) return now;

  let files;
  try {
    files = git('diff', '--name-only', '--no-renames', before, after || 'HEAD').split('\n').filter(Boolean);
  } catch (err) {
    console.warn(`Could not compare ${before}..${after}; sending every page. (${err.message.split('\n')[0]})`);
    return now;
  }

  const was = sitemapAt(before);
  const urls = new Set([
    ...now.filter((u) => !was.includes(u)),   // new pages
    ...was.filter((u) => !now.includes(u)),   // removed pages
  ]);
  // Deepest page first, so apps/app/civitas/… maps to that app, not to /apps/.
  const pages = now.map((u) => u.slice(SITE.length)).sort((a, b) => b.length - a.length);
  for (const file of files) {
    if (file.startsWith('.') || /(^|\/)README\.md$/.test(file)) continue;
    const page = pages.find((p) => (p === '' ? file === 'index.html' : file.startsWith(p)));
    if (page !== undefined) urls.add(SITE + page);
  }
  return [...urls];
}

const urlList = changedUrls();
if (!urlList.length) {
  console.log('No page changed; nothing to send.');
  process.exit(0);
}
console.log(`${urlList.length} page(s):\n  ${urlList.join('\n  ')}`);
if (dryRun) process.exit(0);

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}${KEY}.txt`, urlList }),
});
const body = (await res.text()).trim();
// 200 OK and 202 Accepted both mean the list was taken.
if (res.status === 200 || res.status === 202) {
  console.log(`IndexNow accepted the list (HTTP ${res.status}).`);
} else {
  console.error(`IndexNow refused the list: HTTP ${res.status} ${body}`);
  process.exit(1);
}
