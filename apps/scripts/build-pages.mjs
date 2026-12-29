#!/usr/bin/env node
/* Builds what search engines and link previews read, from apps/data/apps.json:
     apps/app/<id>/index.html   a real page for every app, with its own title, description,
                                link preview and structured data (the store's page markup,
                                so it looks the same and store.js brings it to life)
     apps/index.html            the store's list of apps, between the build-pages markers
     sitemap.xml                every page of the website
   Run from the website's root folder after changing the catalogue:
     node apps/scripts/build-pages.mjs
   With --check it changes nothing, and exits with code 1 if anything is out of date. */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, unlinkSync, rmdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../assets/js/config.js';
import { esc, appPage, appPath, appTitle, appDescription, storeTitle, storeDescription } from '../assets/js/views.js';

const CHECK = process.argv.includes('--check');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'); // apps/
const siteRoot = join(root, '..');
const STORE = CONFIG.storeUrl; // https://…/apps/
const SITE = new URL('../', STORE).href; // https://…/
const ORG_ID = `${SITE}#organization`;
const abs = (path) => new URL(path, STORE).href;

const data = JSON.parse(readFileSync(join(root, 'data/apps.json'), 'utf8'));
const apps = (data.apps || []).filter((a) => !a.hidden);
const ctx = { apps, catById: new Map((data.categories || []).map((c) => [c.id, c])) };

const outputs = new Map(); // path -> contents

/* ---------- helpers ---------- */
function replaceOnce(text, from, to, what) {
  const n = text.split(from).length - 1;
  if (n !== 1) throw new Error(`apps/index.html: expected one ${what}, found ${n}. Has the page's head changed?`);
  return text.replace(from, () => to);
}

function between(text, name, inner) {
  const re = new RegExp(`(<!-- build-pages:${name}[^>]*-->)[\\s\\S]*?(\\n[ \\t]*<!-- /build-pages:${name} -->)`);
  if (!re.test(text)) throw new Error(`apps/index.html: the build-pages:${name} markers are missing`);
  return text.replace(re, (_, open, close) => `${open}${inner}${close}`);
}

const jsonLd = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 1)
  .replace(/</g, '\\u003c')}</script>`;

// Width and height of a PNG or JPEG, read from its header.
function imageSize(file) {
  try {
    const b = readFileSync(file);
    if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* fall through */ }
  return null;
}

const isApk = (l) => /\.apk(?:[?#]|$)/i.test(l.url);
const allLinks = (app) => [...(app.links || []), ...(app.targets || []).flatMap((t) => t.links || [])];
const onlyIn = (list, allowed) => list.length > 0 && list.every((p) => allowed.includes(p));

const APP_CATEGORY = {
  systems: 'BusinessApplication', fintech: 'FinanceApplication', commerce: 'ShoppingApplication',
  learning: 'EducationalApplication', services: 'LifestyleApplication', community: 'LifestyleApplication',
  games: 'GameApplication',
};

/* ---------- structured data for one app ---------- */
function schemaFor(app, pageUrl) {
  const platforms = app.platforms || [];
  const shots = (app.screenshots || []).map((s) => abs(s.src));
  const apk = allLinks(app).find(isApk);
  const external = (app.links || []).filter((l) => !isApk(l)).map((l) => l.url);
  const image = shots[0] || (app.icon ? abs(app.icon) : undefined);
  const base = {
    '@id': `${pageUrl}#app`,
    name: app.name,
    description: app.description || app.tagline,
    url: pageUrl,
    ...(image && { image }),
    ...(app.tags?.length && { keywords: app.tags.join(', ') }),
  };

  // Websites we built for clients: shops and churches, and web-only bookings sites.
  if (['commerce', 'community'].includes(app.category) || (app.category === 'services' && onlyIn(platforms, ['Web']))) {
    return { '@type': 'WebSite', ...base, url: external[0] || pageUrl, creator: { '@id': ORG_ID }, ...(external.length && { sameAs: external }) };
  }

  const type = app.category === 'games' ? 'VideoGame'
    : onlyIn(platforms, ['Web']) ? 'WebApplication'
      : onlyIn(platforms, ['Android', 'iOS']) ? 'MobileApplication'
        : 'SoftwareApplication';
  return {
    '@type': type,
    ...base,
    applicationCategory: APP_CATEGORY[app.category] || 'BusinessApplication',
    ...(platforms.length && { operatingSystem: platforms.join(', ') }),
    ...(type === 'VideoGame' && platforms.length && { gamePlatform: platforms }),
    ...(app.version && { softwareVersion: app.version }),
    ...(shots.length && { screenshot: shots }),
    ...(app.features?.length && { featureList: app.features }),
    ...(apk && {
      downloadUrl: apk.url,
      ...(apk.size && { fileSize: apk.size }),
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KES', url: apk.url },
    }),
    ...(external.length && { sameAs: external }),
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
  };
}

const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: 'Pizza Technologies', url: SITE, logo: abs('assets/img/icon-512.png') };

function crumbs(...items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  };
}

/* ---------- the store's own page ---------- */
const shellPath = join(root, 'index.html');
let shell = readFileSync(shellPath, 'utf8');

shell = shell.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(storeTitle)}</title>`);
shell = shell.replace(/(<meta name="description" content=")[^"]*(">)/, (_, a, b) => `${a}${esc(storeDescription)}${b}`);
shell = between(shell, 'head', `\n  ${jsonLd([
  {
    '@type': 'CollectionPage',
    '@id': STORE,
    url: STORE,
    name: storeTitle,
    description: storeDescription,
    isPartOf: { '@id': `${SITE}#website` },
    publisher: { '@id': ORG_ID },
    breadcrumb: crumbs(['Pizza Technologies', SITE], ['App Store', STORE]),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: apps.length,
      itemListElement: apps.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.name, url: abs(appPath(a)) })),
    },
  },
  ORG_REF,
])}`);
shell = between(shell, 'list', `\n        <ul class="noscript-apps">\n${apps.map((a) => `          <li><a href="${appPath(a)}">${esc(a.name)}</a>: ${esc(a.tagline)}</li>`).join('\n')}\n        </ul>`);
outputs.set(shellPath, shell);

/* ---------- one page per app ---------- */
// The app pages start from the store page, without its list of apps.
const pageShell = between(between(shell, 'head', ''), 'list', '');

for (const app of apps) {
  const path = appPath(app);
  const pageUrl = abs(path);
  const title = appTitle(app);
  const description = appDescription(app);
  const shots = app.screenshots || [];
  const preview = shots.find((s) => s.kind !== 'phone') || shots[0];
  const imgPath = preview?.src || app.icon || 'assets/img/og.jpg';
  const size = imageSize(join(root, imgPath));
  const wide = size ? size.w / size.h > 1.3 : !!preview && preview.kind !== 'phone';
  const imgAlt = preview?.alt || `${app.name} by Pizza Technologies`;

  let html = pageShell;
  // Every relative link on the page is written for the store's folder.
  html = replaceOnce(html, '<meta charset="utf-8">', '<meta charset="utf-8">\n  <base href="../../">', 'charset tag');
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  html = replaceOnce(html, `<meta name="description" content="${esc(storeDescription)}">`, `<meta name="description" content="${esc(description)}">`, 'description');
  html = replaceOnce(html, `<link rel="canonical" href="${STORE}">`, `<link rel="canonical" href="${pageUrl}">`, 'canonical link');
  html = html.replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${esc(`${app.name} · ${app.tagline}`)}">`);
  html = html.replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${esc(description)}">`);
  html = replaceOnce(html, `<meta property="og:url" content="${STORE}">`, `<meta property="og:url" content="${pageUrl}">`, 'og:url');
  const previewTags = /  <meta property="og:image" content="[^"]*">\n  <meta property="og:image:width" content="\d+">\n  <meta property="og:image:height" content="\d+">\n  <meta property="og:image:alt" content="[^"]*">\n  <meta name="twitter:card" content="[^"]*">/;
  if (!previewTags.test(html)) throw new Error('apps/index.html: the og:image and twitter:card tags have changed');
  html = html.replace(/  <meta property="og:image" content="[^"]*">\n  <meta property="og:image:width" content="\d+">\n  <meta property="og:image:height" content="\d+">\n  <meta property="og:image:alt" content="[^"]*">\n  <meta name="twitter:card" content="[^"]*">/, () => [
    `  <meta property="og:image" content="${abs(imgPath)}">`,
    ...(size ? [`  <meta property="og:image:width" content="${size.w}">`, `  <meta property="og:image:height" content="${size.h}">`] : []),
    `  <meta property="og:image:alt" content="${esc(imgAlt)}">`,
    `  <meta name="twitter:card" content="${wide ? 'summary_large_image' : 'summary'}">`,
  ].join('\n'));
  html = between(html, 'head', `\n  ${jsonLd([
    {
      '@type': 'ItemPage',
      '@id': pageUrl,
      url: pageUrl,
      name: title,
      description,
      isPartOf: { '@id': STORE },
      primaryImageOfPage: abs(imgPath),
      breadcrumb: crumbs(['Pizza Technologies', SITE], ['App Store', STORE], [app.name, pageUrl]),
      mainEntity: { '@id': `${pageUrl}#app` },
    },
    schemaFor(app, pageUrl),
    ORG_REF,
  ])}`);
  html = replaceOnce(html, '<body>', `<body data-app="${esc(app.id)}">`, '<body> tag');
  html = replaceOnce(html, '<a class="skip" href="#main">', `<a class="skip" href="${path}#main">`, 'skip link');
  html = html.replace(/(<main id="main" tabindex="-1">)[\s\S]*?(\n  <\/main>)/, (_, open, close) => `${open}${appPage(app, ctx)}${close}`);
  if (!html.includes(`data-app="${esc(app.id)}" style=`)) throw new Error(`${app.id}: the app page markup was not written into <main>`);
  outputs.set(join(root, path, 'index.html'), html);
}

/* ---------- sitemap ---------- */
const imagesOf = (app) => [...new Set([...(app.screenshots || []).map((s) => s.src), ...(app.icon ? [app.icon] : [])])];
// The website's other pages, relative to its root. Add new pages here.
const SITE_PAGES = ['', 'os/', 'os/download/', 'hosting/', 'hosting/domains/', 'hosting/reseller/', 'hosting/vps/', 'hosting/dedicated/', 'web-design/', 'pos/', 'apps/app/blockaroni/privacy/'];
const urlEntry = (loc, images = []) => `  <url>\n    <loc>${esc(loc)}</loc>\n${images.map((i) => `    <image:image><image:loc>${esc(abs(i))}</image:loc></image:image>\n`).join('')}  </url>`;
outputs.set(join(siteRoot, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<!-- Written by apps/scripts/build-pages.mjs: run it after changing apps/data/apps.json. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[
    ...SITE_PAGES.map((p) => urlEntry(new URL(p, SITE).href)),
    urlEntry(STORE),
    ...apps.map((a) => urlEntry(abs(appPath(a)), imagesOf(a))),
  ].join('\n')}
</urlset>
`);

/* ---------- write, or check ---------- */
const stale = [];
for (const [file, text] of outputs) {
  const now = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (now === text) continue;
  stale.push(relative(siteRoot, file));
  if (!CHECK) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
}

// Pages of apps that were removed or hidden.
const pagesDir = join(root, 'app');
const keep = new Set(apps.map((a) => a.id));
for (const id of existsSync(pagesDir) ? readdirSync(pagesDir) : []) {
  if (keep.has(id)) continue;
  const page = join(pagesDir, id, 'index.html');
  stale.push(`${relative(siteRoot, page)} (no longer in the catalogue)`);
  if (!CHECK && existsSync(page)) {
    unlinkSync(page);
    if (readdirSync(join(pagesDir, id)).length === 0) rmdirSync(join(pagesDir, id));
  }
}

if (CHECK) {
  if (stale.length) {
    console.error(`✗ These files are out of date. Run: node apps/scripts/build-pages.mjs\n${stale.map((s) => `  - ${s}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`✓ App pages, store list and sitemap are up to date (${apps.length} apps).`);
} else {
  console.log(stale.length ? `✓ Wrote ${stale.length} file${stale.length === 1 ? '' : 's'}:\n${stale.map((s) => `  - ${s}`).join('\n')}` : '✓ Everything was already up to date.');
  console.log(`  ${apps.length} app pages, the store's list of apps and sitemap.xml`);
}
