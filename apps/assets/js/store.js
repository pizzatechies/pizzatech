/* =========================================================
   Pizza Technologies App Store
   A static, data-driven store: everything shown comes from
   data/apps.json. Routes (hash-based, so it works on any
   static host):  #/            home + full catalogue
                  #/?cat=..&status=..&q=..&sort=..   filtered
                  #/app/<id>    one app's page
   ========================================================= */

import { CONFIG, STATUSES } from './config.js';
import { appIcon, ui } from './icons.js';

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STATUS_ORDER = Object.keys(STATUSES);

const store = { apps: [], categories: [], byId: new Map(), catById: new Map() };
const view = { name: null, spotlightTimer: null };
const main = $('#main');

/* ---------- helpers ---------- */
const statusLabel = (app) => app.statusLabel || STATUSES[app.status]?.label || app.status;
const catLabel = (id) => store.catById.get(id)?.label || id;
const isExternal = (url) => /^https?:\/\//i.test(url);
const isDownload = (url) => /\.(apk|aab|zip|exe|msi|dmg)(?:[?#]|$)/i.test(url);
const linkAttrs = (url) => (isDownload(url) ? ' download' : isExternal(url) ? ' target="_blank" rel="noopener"' : '');
const linkIcon = (url) => ui(isDownload(url) ? 'download' : isExternal(url) ? 'external' : 'arrow');
const whatsapp = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
const appUrl = (app) => `${location.origin}${location.pathname}#/app/${app.id}`;

function pill(app) {
  return `<span class="pill pill--${esc(app.status)}"><i aria-hidden="true"></i>${esc(statusLabel(app))}</span>`;
}

// The WhatsApp call to action shown on an app's page.
function ctaFor(app) {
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

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 3200);
}

function setMeta(title, description) {
  document.title = title;
  const d = $('meta[name="description"]');
  if (d && description) d.setAttribute('content', description);
}

/* ---------- data ---------- */
async function load() {
  const res = await fetch('data/apps.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`data/apps.json returned ${res.status}`);
  const data = await res.json();
  store.categories = data.categories || [];
  store.categories.forEach((c) => store.catById.set(c.id, c));
  store.apps = (data.apps || []).filter((a) => !a.hidden);
  store.apps.forEach((a, i) => { a._order = i; store.byId.set(a.id, a); });
}

/* ---------- routing ---------- */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs) };
}

function hashFor(params) {
  const qs = params.toString();
  return qs ? `#/?${qs}` : '#/';
}

function route() {
  const { parts, params } = parseHash();
  stopSpotlight();
  if (parts[0] === 'app' && parts[1]) {
    const app = store.byId.get(parts[1]);
    return app ? renderApp(app) : renderNotFound();
  }
  if (parts.length === 0 || parts[0] === 'browse') {
    // Filter changes on the home page only refresh the listing, so the page doesn't jump.
    if (view.name === 'home') return updateListing(params);
    return renderHome(params);
  }
  return renderNotFound();
}

/* ---------- search & filters ---------- */
function getFilters(params) {
  return {
    q: (params.get('q') || '').trim(),
    cat: params.get('cat') || '',
    status: params.get('status') || '',
    sort: params.get('sort') || 'featured',
  };
}

function hasFilters(f) { return !!(f.q || f.cat || f.status || f.sort !== 'featured'); }

// Lower-case, drop accents and punctuation: "M-Pesa" -> "mpesa", "Nuvoré" -> "nuvore".
const norm = (s = '') => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, '');

function score(app, terms) {
  const name = norm(app.name);
  const hay = norm([app.name, app.tagline, app.description, app.kind, catLabel(app.category), statusLabel(app), ...(app.tags || []), ...(app.features || []), ...(app.platforms || []), ...(app.targets || []).flatMap((t) => [t.name, t.for, ...(t.features || [])])].join(' '));
  let s = 0;
  for (const t of terms) {
    if (!hay.includes(t)) return -1;
    if (name.startsWith(t)) s += 10;
    else if (name.includes(t)) s += 6;
    else s += 1;
  }
  return s;
}

function filterApps(f) {
  const terms = norm(f.q).split(/\s+/).filter(Boolean);
  let list = store.apps
    .filter((a) => (!f.cat || a.category === f.cat) && (!f.status || a.status === f.status))
    .map((a) => ({ a, s: terms.length ? score(a, terms) : 0 }))
    .filter((x) => x.s >= 0);

  const featuredRank = (a) => (a.featured ? 0 : 1);
  const statusRank = (a) => STATUS_ORDER.indexOf(a.status);
  const sorters = {
    featured: (x, y) => (terms.length ? y.s - x.s : 0) || featuredRank(x.a) - featuredRank(y.a) || x.a._order - y.a._order,
    status: (x, y) => statusRank(x.a) - statusRank(y.a) || x.a._order - y.a._order,
    az: (x, y) => x.a.name.localeCompare(y.a.name),
  };
  list.sort(sorters[f.sort] || sorters.featured);
  return list.map((x) => x.a);
}

/* ---------- cards ---------- */
function card(app) {
  const link = app.links?.[0];
  const cta = link
    ? `<a class="card-cta" href="${esc(link.url)}"${linkAttrs(link.url)} aria-label="${esc(link.label)}: ${esc(app.name)}">${esc(link.short || (app.status === 'live' ? 'Open' : 'Preview'))} ${linkIcon(link.url)}</a>`
    : '';
  return `<article class="card" style="--accent:${esc(app.accent || '#e0b25a')}">
    <div class="card-icon">${appIcon(app, { label: false })}</div>
    <div class="card-body">
      <p class="card-kind">${esc(app.kind || catLabel(app.category))}</p>
      <h3 class="card-name"><a class="card-link" href="#/app/${esc(app.id)}">${esc(app.name)}</a></h3>
      <p class="card-tag">${esc(app.tagline)}</p>
      <div class="card-foot">${pill(app)}${cta}</div>
    </div>
  </article>`;
}

function grid(apps) {
  return `<div class="grid">${apps.map(card).join('')}</div>`;
}

/* ---------- home ---------- */
function stats() {
  const count = (fn) => store.apps.filter(fn).length;
  return [
    { n: store.apps.length, l: 'apps' },
    { n: count((a) => a.status === 'live'), l: 'live now' },
    { n: count((a) => a.status === 'preview' || a.status === 'ready'), l: 'to try' },
    { n: count((a) => a.status === 'coming' || a.status === 'development'), l: 'in the oven' },
  ];
}

function cover(app) {
  return `<div class="cover" style="--accent:${esc(app.accent || '#e0b25a')}" aria-hidden="true">
    <div class="cover-icon">${appIcon(app, { label: false })}</div>
    <div class="cover-bake"><span>${app.status === 'ready' ? '✓ Out of the oven' : '🔥 In the oven'}</span><b><i style="width:${app.status === 'ready' ? 100 : 62}%"></i></b></div>
  </div>`;
}

function spotlightSlide(app, i) {
  const shot = app.screenshots?.find((s) => s.kind !== 'phone');
  const link = app.links?.[0];
  return `<article class="spot-slide${i === 0 ? ' is-active' : ''}" data-i="${i}" aria-roledescription="slide" aria-label="${i + 1} of FEATURED_COUNT: ${esc(app.name)}"${i === 0 ? '' : ' hidden'}>
    <a class="spot-media" href="#/app/${esc(app.id)}" tabindex="-1" aria-hidden="true">
      ${shot ? `<img src="${esc(shot.src)}" alt="" width="1280" height="800" ${i === 0 ? '' : 'loading="lazy"'}>` : cover(app)}
    </a>
    <div class="spot-info">
      <div class="spot-head">${appIcon(app, { label: false })}<div><p class="card-kind">${esc(app.kind || catLabel(app.category))}</p><h3>${esc(app.name)}</h3></div></div>
      <p class="spot-tag">${esc(app.tagline)}</p>
      <div class="spot-meta">${pill(app)}${app.statusNote ? `<span class="muted">${esc(app.statusNote)}</span>` : ''}</div>
      <div class="spot-actions">
        <a class="btn btn-primary btn-sm" href="#/app/${esc(app.id)}"><span>View app</span>${ui('arrow')}</a>
        ${link ? `<a class="btn btn-ghost btn-sm" href="${esc(link.url)}"${linkAttrs(link.url)}><span>${esc(link.label)}</span>${linkIcon(link.url)}</a>` : ''}
      </div>
    </div>
  </article>`;
}

function renderHome(params) {
  view.name = 'home';
  setMeta(`App Store — Pizza Technologies`, 'Every app, platform and system built by Pizza Technologies, in one place. Open what is live, try the previews and get notified when new apps launch.');

  const featured = store.apps.filter((a) => a.featured);
  const cats = store.categories.filter((c) => store.apps.some((a) => a.category === c.id));

  main.innerHTML = `
  <section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <p class="eyebrow"><span class="prompt">$</span> pizzatech apps --all</p>
        <h1>Every app we bake, <em>in one place.</em></h1>
        <p class="lede">Websites, business systems, fintech, learning and games, built by Pizza Technologies. Open what's live, try the previews, and hear first when the next one comes out of the oven.</p>
        <ul class="stats">${stats().map((s) => `<li><b>${s.n}</b><span>${esc(s.l)}</span></li>`).join('')}</ul>
      </div>
      ${featured.length ? `
      <div class="spotlight" aria-roledescription="carousel" aria-label="Featured apps">
        <div class="spot-track">${featured.map(spotlightSlide).join('').replaceAll('FEATURED_COUNT', featured.length)}</div>
        <div class="spot-nav">
          <button class="spot-btn" data-dir="-1" type="button" aria-label="Previous featured app">${ui('left')}</button>
          <div class="spot-dots" role="group" aria-label="Choose a featured app">${featured.map((a, i) => `<button type="button" class="spot-dot${i === 0 ? ' is-active' : ''}" data-i="${i}" aria-label="Show ${esc(a.name)}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('')}</div>
          <button class="spot-btn" data-dir="1" type="button" aria-label="Next featured app">${ui('right')}</button>
        </div>
      </div>` : ''}
    </div>
  </section>

  <section class="catalog" id="catalog" aria-labelledby="catalog-title">
    <div class="container">
      <div class="catalog-head">
        <h2 id="catalog-title" class="sec-title">Browse the <em>menu</em></h2>
        <div class="sort">
          <label for="sort">Sort</label>
          <select id="sort">
            <option value="featured">Featured</option>
            <option value="status">Live first</option>
            <option value="az">A–Z</option>
          </select>
        </div>
      </div>
      <div class="filters">
        <div class="chips" role="group" aria-label="Filter by category">
          <button type="button" class="chip" data-cat="">All <span>${store.apps.length}</span></button>
          ${cats.map((c) => `<button type="button" class="chip" data-cat="${esc(c.id)}">${esc(c.label)} <span>${store.apps.filter((a) => a.category === c.id).length}</span></button>`).join('')}
        </div>
        <div class="chips chips--status" role="group" aria-label="Filter by status">
          ${STATUS_ORDER.filter((s) => store.apps.some((a) => a.status === s)).map((s) => `<button type="button" class="chip chip--status" data-status="${s}"><i class="dot dot--${s}" aria-hidden="true"></i>${esc(STATUSES[s].label)}</button>`).join('')}
        </div>
      </div>
      <p class="result-count" id="result-count" aria-live="polite"></p>
      <div id="listing"></div>
    </div>
  </section>

  <section class="order">
    <div class="container order-box">
      <div>
        <p class="eyebrow">${ui('flame')} Got an idea?</p>
        <h2 class="sec-title">Your app could be <em>next on the menu.</em></h2>
        <p class="lede">Tell us what you need: a website, a mobile app, a management system or something nobody has built yet. We'll bake it.</p>
      </div>
      <div class="order-actions">
        <a class="btn btn-primary" href="${CONFIG.mainSite}#order"><span>Start a project</span>${ui('arrow')}</a>
        <a class="btn btn-ghost" href="${whatsapp("Hello Pizza Technologies, I'd like to talk about a project.")}" target="_blank" rel="noopener">${ui('chat')}<span>Chat on WhatsApp</span></a>
      </div>
    </div>
  </section>`;

  $('#sort').addEventListener('change', (e) => setParam('sort', e.target.value === 'featured' ? '' : e.target.value));
  $$('.chip[data-cat]').forEach((b) => b.addEventListener('click', () => setParam('cat', b.dataset.cat)));
  $$('.chip[data-status]').forEach((b) => b.addEventListener('click', () => {
    const cur = getFilters(parseHash().params).status;
    setParam('status', cur === b.dataset.status ? '' : b.dataset.status);
  }));
  initSpotlight();
  updateListing(params);
  window.scrollTo(0, 0);
  if (hasFilters(getFilters(params))) $('#catalog').scrollIntoView();
}

function setParam(key, value) {
  const params = parseHash().params;
  if (value) params.set(key, value); else params.delete(key);
  history.replaceState(null, '', hashFor(params));
  route();
}

function updateListing(params) {
  const f = getFilters(params);
  const listing = $('#listing');
  if (!listing) return renderHome(params);

  $$('.chip[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === f.cat)));
  $$('.chip[data-status]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.status === f.status)));
  $('#sort').value = f.sort;
  const search = $('#search');
  if (search && document.activeElement !== search) search.value = f.q;

  if (!hasFilters(f)) {
    // Default view: shelves grouped by status.
    const shelves = [
      { title: 'Live now', sub: 'Up and running. Open them today.', apps: store.apps.filter((a) => a.status === 'live') },
      { title: 'Try the previews', sub: 'Live demos and systems ready to deploy for your business.', apps: store.apps.filter((a) => a.status === 'preview' || a.status === 'ready') },
      { title: 'In the oven', sub: 'Being built right now. Ask to be notified when they launch.', apps: store.apps.filter((a) => a.status === 'development' || a.status === 'coming') },
    ].filter((s) => s.apps.length);
    $('#result-count').textContent = '';
    listing.innerHTML = shelves.map((s) => `
      <div class="shelf">
        <div class="shelf-head"><h3>${esc(s.title)} <span>${s.apps.length}</span></h3><p>${esc(s.sub)}</p></div>
        ${grid(s.apps)}
      </div>`).join('');
    return;
  }

  const apps = filterApps(f);
  const bits = [];
  if (f.cat) bits.push(catLabel(f.cat));
  if (f.status) bits.push(STATUSES[f.status]?.label || f.status);
  if (f.q) bits.push(`“${f.q}”`);
  $('#result-count').innerHTML = `${apps.length} ${apps.length === 1 ? 'app' : 'apps'}${bits.length ? ` · ${esc(bits.join(' · '))}` : ''} <button type="button" class="link-btn" id="clear-filters">Clear filters</button>`;
  $('#clear-filters').addEventListener('click', clearFilters);

  const blurb = f.cat && store.catById.get(f.cat)?.blurb;
  listing.innerHTML = (blurb ? `<p class="cat-blurb">${esc(blurb)}</p>` : '') + (apps.length
    ? grid(apps)
    : `<div class="empty"><p class="empty-emoji" aria-hidden="true">🍕</p><h3>Nothing on the menu matches that.</h3><p>Try another search, or tell us what you're looking for and we may already be baking it.</p>
        <div class="empty-actions"><button type="button" class="btn btn-ghost btn-sm" id="empty-clear"><span>Clear filters</span></button>
        <a class="btn btn-primary btn-sm" href="${whatsapp(`Hello Pizza Technologies, I'm looking for an app${f.q ? ` for "${f.q}"` : ''}.`)}" target="_blank" rel="noopener"><span>Ask us on WhatsApp</span>${ui('external')}</a></div></div>`);
  $('#empty-clear')?.addEventListener('click', clearFilters);
}

function clearFilters() {
  const s = $('#search');
  if (s) s.value = '';
  history.replaceState(null, '', '#/');
  route();
}

/* ---------- spotlight carousel ---------- */
function initSpotlight() {
  const root = $('.spotlight');
  if (!root) return;
  const slides = $$('.spot-slide', root);
  const dots = $$('.spot-dot', root);
  let index = 0;

  const show = (i) => {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { s.hidden = k !== index; s.classList.toggle('is-active', k === index); });
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === index); d.toggleAttribute('aria-current', k === index); });
  };
  $$('.spot-btn', root).forEach((b) => b.addEventListener('click', () => { show(index + Number(b.dataset.dir)); restart(); }));
  dots.forEach((d) => d.addEventListener('click', () => { show(Number(d.dataset.i)); restart(); }));

  let paused = false;
  const restart = () => {
    stopSpotlight();
    if (REDUCED || slides.length < 2) return;
    view.spotlightTimer = setInterval(() => { if (!paused && !document.hidden) show(index + 1); }, 6500);
  };
  root.addEventListener('mouseenter', () => { paused = true; });
  root.addEventListener('mouseleave', () => { paused = false; });
  root.addEventListener('focusin', () => { paused = true; });
  root.addEventListener('focusout', () => { paused = false; });
  restart();
}

function stopSpotlight() {
  clearInterval(view.spotlightTimer);
  view.spotlightTimer = null;
}

/* ---------- app page ---------- */
function installHelp(app) {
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
function targetsSection(app) {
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

function renderApp(app) {
  view.name = 'app';
  setMeta(`${app.name} — Pizza Technologies App Store`, `${app.name}: ${app.tagline}`);
  const cta = ctaFor(app);
  const [primary, ...more] = app.links || [];
  const shots = app.screenshots || [];
  const related = [
    ...store.apps.filter((a) => a.id !== app.id && a.category === app.category),
    ...store.apps.filter((a) => a.id !== app.id && a.category !== app.category && a.featured),
    ...store.apps.filter((a) => a.id !== app.id && a.category !== app.category && !a.featured),
  ].slice(0, 4);

  const details = [
    ['Category', catLabel(app.category)],
    app.kind && ['Type', app.kind],
    ['Status', statusLabel(app) + (app.statusNote ? ` · ${app.statusNote}` : '')],
    app.platforms?.length && ['Platforms', app.platforms.join(' · ')],
    app.version && ['Version', app.version],
    ['Made by', 'Pizza Technologies'],
  ].filter(Boolean);

  main.innerHTML = `
  <article class="app-page" style="--accent:${esc(app.accent || '#e0b25a')}">
    <div class="container">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="#/">${ui('back')} All apps</a><span aria-hidden="true">/</span><a href="#/?cat=${esc(app.category)}">${esc(catLabel(app.category))}</a>
      </nav>

      <header class="app-head">
        <div class="app-head-icon">${appIcon(app)}</div>
        <div class="app-head-main">
          <p class="card-kind">${esc(app.kind || catLabel(app.category))}</p>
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

      ${related.length ? `<section class="related"><div class="shelf-head"><h3>More from the oven</h3></div>${grid(related)}</section>` : ''}
    </div>
  </article>`;

  $('#share').addEventListener('click', () => share(app));
  $$('.shot').forEach((b) => b.addEventListener('click', () => openLightbox(shots, Number(b.dataset.i))));
  window.scrollTo(0, 0);
  $('.app-head h1').focus({ preventScroll: true });
}

async function share(app) {
  const url = appUrl(app);
  const data = { title: `${app.name} — Pizza Technologies`, text: app.tagline, url };
  if (navigator.share) {
    try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied. Paste it anywhere to share.');
  } catch {
    prompt('Copy this link:', url);
  }
}

/* ---------- lightbox ---------- */
function openLightbox(shots, start) {
  const dlg = $('#lightbox');
  const img = $('img', dlg);
  const cap = $('.lb-cap', dlg);
  let i = start;
  const show = () => {
    const s = shots[i];
    img.src = s.src;
    img.alt = s.alt || '';
    img.className = s.kind === 'phone' ? 'is-phone' : '';
    cap.textContent = `${s.alt || ''} · ${i + 1} / ${shots.length}`;
  };
  dlg.onclick = (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.lb === 'prev') { i = (i - 1 + shots.length) % shots.length; show(); }
    else if (b?.dataset.lb === 'next') { i = (i + 1) % shots.length; show(); }
    else if (b?.dataset.lb === 'close' || e.target === dlg) dlg.close();
  };
  dlg.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') { i = (i - 1 + shots.length) % shots.length; show(); }
    if (e.key === 'ArrowRight') { i = (i + 1) % shots.length; show(); }
  };
  $$('[data-lb="prev"], [data-lb="next"]', dlg).forEach((b) => { b.hidden = shots.length < 2; });
  show();
  dlg.showModal();
}

/* ---------- not found ---------- */
function renderNotFound() {
  view.name = '404';
  setMeta('Not found — Pizza Technologies App Store');
  main.innerHTML = `<section class="notfound"><div class="container">
    <p class="empty-emoji" aria-hidden="true">🍕</p>
    <h1 tabindex="-1">This slice isn't on the menu.</h1>
    <p class="lede">The app you're looking for may have moved or been renamed.</p>
    <a class="btn btn-primary" href="#/"><span>Back to all apps</span>${ui('arrow')}</a>
  </div></section>`;
  $('h1', main).focus({ preventScroll: true });
}

/* ---------- header search ---------- */
function initSearch() {
  const input = $('#search');
  const form = $('#search-form');
  form.addEventListener('submit', (e) => { e.preventDefault(); input.blur(); $('#catalog')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); });
  input.addEventListener('input', () => {
    const { parts, params } = parseHash();
    const q = input.value.trim();
    if (q) params.set('q', q); else params.delete('q');
    if (parts[0] === 'app' || view.name !== 'home') {
      location.hash = hashFor(params); // new history entry when leaving an app page
    } else {
      history.replaceState(null, '', hashFor(params));
      route();
      const catalog = $('#catalog');
      if (q && catalog && catalog.getBoundingClientRect().top > window.innerHeight * 0.6) {
        catalog.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
      }
    }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { input.value = ''; input.dispatchEvent(new Event('input')); input.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      input.focus();
    }
  });
}

/* ---------- boot ---------- */
async function boot() {
  initSearch();
  $('#year').textContent = new Date().getFullYear();
  $('#footer-wa').href = whatsapp("Hello Pizza Technologies, I'd like to talk about a project.");
  $('#footer-email').href = `mailto:${CONFIG.email}`;
  $('#footer-email').textContent = CONFIG.email;
  try {
    await load();
  } catch (err) {
    console.error(err);
    main.innerHTML = `<section class="notfound"><div class="container"><h1>The oven is cold.</h1><p class="lede">We couldn't load the app list. Check your connection and refresh the page.</p><p class="muted">${location.protocol === 'file:' ? 'Tip: open this site through a web server (see README), not straight from the file system.' : ''}</p></div></section>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
