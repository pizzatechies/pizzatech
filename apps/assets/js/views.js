/* =========================================================
   HTML for the store's cards and app pages, as plain strings.
   No DOM here: the browser store (store.js) and the page
   generator (scripts/build-pages.mjs) both use these, so a
   generated app page matches the one the store shows.
   ctx = { apps, catById } (the loaded catalogue).
   ========================================================= */

import { CONFIG, STATUSES } from './config.js';
import { appIcon, ui } from './icons.js';

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const statusLabel = (app) => app.statusLabel || STATUSES[app.status]?.label || app.status;
export const catLabel = (ctx, id) => ctx.catById.get(id)?.label || id;
export const isExternal = (url) => /^https?:\/\//i.test(url);
export const isDownload = (url) => /\.(apk|aab|zip|exe|msi|dmg)(?:[?#]|$)/i.test(url);
export const linkAttrs = (url) => (isDownload(url) ? ' download' : isExternal(url) ? ' target="_blank" rel="noopener"' : '');
export const linkIcon = (url) => ui(isDownload(url) ? 'download' : isExternal(url) ? 'external' : 'arrow');
export const whatsapp = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;

// The store home's title and description (also written into index.html by the page generator).
export const storeTitle = 'Pizza Technologies App Store: Apps, Systems & Free Games';
export const storeDescription = 'Free Android games and apps made in Kenya, and business systems to try or deploy: TenantFlex, Ecclesia, Lugha Zetu, Civitas and more by Pizza Technologies.';

// Every app has a real page at app/<id>/, relative to the store's folder.
export const appPath = (app) => `app/${encodeURIComponent(app.id)}/`;
// "Civitas (City builder, 3D game) | Pizza Technologies"
export const appTitle = (app) => {
  const kind = [app.kind?.replaceAll(' · ', ', '), app.category === 'games' && !/game/i.test(app.kind || '') ? 'game' : ''].filter(Boolean).join(' ');
  return `${app.name}${kind ? ` (${kind})` : ''} | Pizza Technologies`;
};
export const appDescription = (app) => {
  const text = `${app.tagline} ${app.description || ''}`.replace(/\s+/g, ' ').trim();
  if (text.length <= 158) return text;
  const cut = text.slice(0, 157);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

export function pill(app) {
  return `<span class="pill pill--${esc(app.status)}"><i aria-hidden="true"></i>${esc(statusLabel(app))}</span>`;
}

// The WhatsApp call to action shown on an app's page.
export function ctaFor(app) {
  if (app.cta) return { label: app.cta.label, message: app.cta.message };
  const hi = 'Hello Pizza Technologies,';
  switch (app.status) {
    case 'coming':
    case 'development':
      return { label: 'Notify me on WhatsApp', message: `${hi} please let me know when ${app.name} launches.` };
    case 'preview':
      return { label: 'Get early access', message: `${hi} I'm interested in ${app.name}. I'd like early access when it launches.` };
    case 'ready':
      return { label: `Deploy ${app.name} for me`, message: `${hi} I'd like ${app.name} deployed for my business.` };
    default:
      return { label: `Ask about ${app.name}`, message: `${hi} I have a question about ${app.name}.` };
  }
}

/* ---------- cards ---------- */
export function card(app, ctx) {
  const link = app.links?.[0];
  const cta = link
    ? `<a class="card-cta" href="${esc(link.url)}"${linkAttrs(link.url)} aria-label="${esc(link.label)}: ${esc(app.name)}">${esc(link.short || (app.status === 'live' ? 'Open' : 'Preview'))} ${linkIcon(link.url)}</a>`
    : '';
  return `<article class="card" style="--accent:${esc(app.accent || '#e0b25a')}">
    <div class="card-icon">${appIcon(app, { label: false })}</div>
    <div class="card-body">
      <p class="card-kind">${esc(app.kind || catLabel(ctx, app.category))}</p>
      <h3 class="card-name"><a class="card-link" href="${appPath(app)}">${esc(app.name)}</a></h3>
      <p class="card-tag">${esc(app.tagline)}</p>
      <div class="card-foot">${pill(app)}${cta}</div>
    </div>
  </article>`;
}

export function grid(apps, ctx) {
  return `<div class="grid">${apps.map((a) => card(a, ctx)).join('')}</div>`;
}

export function cover(app) {
  return `<div class="cover" style="--accent:${esc(app.accent || '#e0b25a')}" aria-hidden="true">
    <div class="cover-icon">${appIcon(app, { label: false })}</div>
    <div class="cover-bake"><span>${app.status === 'ready' ? '✓ Out of the oven' : '🔥 In the oven'}</span><b><i style="width:${app.status === 'ready' ? 100 : 62}%"></i></b></div>
  </div>`;
}

/* ---------- app page ---------- */
export function installHelp(app) {
  const isApk = (l) => /\.apk(?:[?#]|$)/i.test(l.url);
  const apks = [...(app.links || []), ...(app.targets || []).flatMap((t) => t.links || [])].filter(isApk);
  if (!apks.length) return '';
  const apk = apks[0];
  const sizes = [...new Set(apks.map((l) => l.size).filter(Boolean))];
  const size = sizes.length === 1 ? (apks.length > 1 ? `${sizes[0]} each` : sizes[0]) : '';
  const facts = [app.version && `Version ${app.version}`, size, apk.requires].filter(Boolean);
  const tapLinks = apks.map((l) => `<a href="${esc(l.url)}"${linkAttrs(l.url)}>${esc(l.label)}</a>`).join(' or ');
  return `<section class="install" aria-label="Installing on Android">
    <h2>Installing on Android</h2>
    <ol>
      <li>On your Android phone, tap ${apks.length > 1 ? `the app you need: ${tapLinks}` : tapLinks}.</li>
      <li>Open the file when the download finishes.</li>
      <li>If your phone asks, allow your browser to install apps, then tap <b>Install</b>.</li>
    </ol>
    ${facts.length ? `<p class="install-facts">${facts.map(esc).join(' · ')}</p>` : ''}
    ${apks.filter((l) => l.sha256).map((l) => `<p class="install-hash"><span>SHA-256${apks.length > 1 ? ` · ${esc(l.label)}` : ''}</span> <code>${esc(l.sha256)}</code></p>`).join('')}
  </section>`;
}

// One listing, several apps for different people (e.g. a client app and a worker app).
export function targetsSection(app) {
  if (!app.targets?.length) return '';
  return `<h2>Who it's for</h2>
    <div class="targets">${app.targets.map((t) => `
      <article class="target">
        <header class="target-head">
          ${t.icon ? `<img class="target-icon" src="${esc(t.icon)}" alt="" width="48" height="48" loading="lazy">` : ''}
          <div><h3>${esc(t.name)}</h3>${t.for ? `<p class="target-for">${esc(t.for)}</p>` : ''}</div>
        </header>
        ${t.features?.length ? `<ul class="features">${t.features.map((f) => `<li>${ui('check')}<span>${esc(f)}</span></li>`).join('')}</ul>` : ''}
        ${t.links?.length ? `<div class="target-links">${t.links.map((l, i) => `<a class="btn ${i === 0 ? 'btn-primary' : 'btn-ghost'} btn-sm" href="${esc(l.url)}"${linkAttrs(l.url)}><span>${esc(l.label)}</span>${linkIcon(l.url)}</a>`).join('')}</div>` : ''}
      </article>`).join('')}
    </div>`;
}

export function relatedApps(app, ctx) {
  return [
    ...ctx.apps.filter((a) => a.id !== app.id && a.category === app.category),
    ...ctx.apps.filter((a) => a.id !== app.id && a.category !== app.category && a.featured),
    ...ctx.apps.filter((a) => a.id !== app.id && a.category !== app.category && !a.featured),
  ].slice(0, 4);
}

// The whole app page, as the contents of <main>.
export function appPage(app, ctx) {
  const cta = ctaFor(app);
  const [primary, ...more] = app.links || [];
  const shots = app.screenshots || [];
  const related = relatedApps(app, ctx);

  const details = [
    ['Category', catLabel(ctx, app.category)],
    app.kind && ['Type', app.kind],
    ['Status', statusLabel(app) + (app.statusNote ? ` · ${app.statusNote}` : '')],
    app.platforms?.length && ['Platforms', app.platforms.join(' · ')],
    app.version && ['Version', app.version],
    ['Made by', 'Pizza Technologies'],
  ].filter(Boolean);

  return `
  <article class="app-page" data-app="${esc(app.id)}" style="--accent:${esc(app.accent || '#e0b25a')}">
    <div class="container">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="#/">${ui('back')} All apps</a><span aria-hidden="true">/</span><a href="#/?cat=${esc(app.category)}">${esc(catLabel(ctx, app.category))}</a>
      </nav>

      <header class="app-head">
        <div class="app-head-icon">${appIcon(app)}</div>
        <div class="app-head-main">
          <p class="card-kind">${esc(app.kind || catLabel(ctx, app.category))}</p>
          <h1 tabindex="-1">${esc(app.name)}</h1>
          <p class="app-tagline">${esc(app.tagline)}</p>
          <div class="spot-meta">${pill(app)}${app.statusNote ? `<span class="muted">${esc(app.statusNote)}</span>` : ''}</div>
        </div>
        <div class="app-actions">
          ${primary ? `<a class="btn btn-primary" href="${esc(primary.url)}"${linkAttrs(primary.url)}><span>${esc(primary.label)}</span>${linkIcon(primary.url)}</a>` : ''}
          ${more.map((l) => `<a class="btn btn-ghost" href="${esc(l.url)}"${linkAttrs(l.url)}><span>${esc(l.label)}</span>${linkIcon(l.url)}</a>`).join('')}
          <a class="btn ${primary ? 'btn-ghost' : 'btn-primary'}" href="${whatsapp(cta.message)}" target="_blank" rel="noopener" data-wa>${ui(app.status === 'coming' || app.status === 'development' ? 'bell' : 'chat')}<span>${esc(cta.label)}</span></a>
          <button type="button" class="btn btn-icon" id="share" aria-label="Share ${esc(app.name)}">${ui('share')}</button>
        </div>
      </header>

      ${shots.length ? `
      <section class="gallery" aria-label="Screenshots">
        <div class="gallery-track">
          ${shots.map((s, i) => `<button type="button" class="shot shot--${esc(s.kind || 'desktop')}" data-i="${i}" aria-label="View screenshot ${i + 1} of ${shots.length}: ${esc(s.alt || app.name)}">
            <img src="${esc(s.src)}" alt="${esc(s.alt || '')}" loading="${i < 2 ? 'eager' : 'lazy'}">
          </button>`).join('')}
        </div>
      </section>` : `<section class="gallery gallery--empty">${cover(app)}<p class="muted">${app.status === 'ready' ? 'Screens are shared on request. Ask us for a walkthrough.' : 'Screenshots arrive when it comes out of the oven.'}</p></section>`}

      <div class="app-body">
        <div class="app-about">
          <h2>About ${esc(app.name)}</h2>
          <p>${esc(app.description || app.tagline)}</p>
          ${app.features?.length ? `<h2>What it does</h2><ul class="features">${app.features.map((f) => `<li>${ui('check')}<span>${esc(f)}</span></li>`).join('')}</ul>` : ''}
          ${targetsSection(app)}
          ${installHelp(app)}
          ${app.tags?.length ? `<ul class="tags" aria-label="Tags">${app.tags.map((t) => `<li><a href="#/?q=${encodeURIComponent(t)}">${esc(t)}</a></li>`).join('')}</ul>` : ''}
        </div>
        <aside class="app-side">
          <h2>Details</h2>
          <dl class="details">${details.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <div class="side-cta">
            <p>${app.category === 'systems' ? 'Want this running for your organisation?' : 'Questions, or want something like this?'}</p>
            <a class="btn btn-ghost btn-sm" href="${whatsapp(cta.message)}" target="_blank" rel="noopener">${ui('chat')}<span>WhatsApp us</span></a>
            <a class="btn btn-ghost btn-sm" href="mailto:${CONFIG.email}?subject=${encodeURIComponent(app.name)}"><span>Email us</span></a>
          </div>
        </aside>
      </div>

      ${related.length ? `<section class="related"><div class="shelf-head"><h3>More from the oven</h3></div>${grid(related, ctx)}</section>` : ''}
    </div>
  </article>`;
}
