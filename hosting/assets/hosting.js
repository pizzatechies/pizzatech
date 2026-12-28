/* Pizza Technologies Hosting: shared helpers for every store page.
   Pricing, currency, the cart (kept in this browser), domain lookups,
   icons, and the nav. Pages call PTH.* from their own scripts. */
(function () {
  'use strict';
  const C = window.PTH_CATALOG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BASE = document.body.dataset.base || '';
  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------- storage that never throws ---------- */
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: keep going in memory */ } }
  };

  /* ---------- prices ---------- */
  const round10 = (n) => Math.round(n / 10) * 10;
  const cycle = (id) => C.cycles.find((c) => c.id === id) || C.cycles.find((c) => c.id === C.defaultCycle);
  const plan = (id) => C.plans.find((p) => p.id === id);
  const addon = (id) => C.addons.find((a) => a.id === id);
  const tld = (t) => C.tlds.find((x) => x.tld === t);
  const posPlan = (id) => (C.pos ? C.pos.plans.find((p) => p.id === id) : undefined);
  // Reseller and VPS plans: billed monthly with a one-time setup fee
  const FAMILY_NAMES = { reseller: 'Reseller hosting', vps: 'VPS hosting' };
  // title: "Reseller hosting R2 · Pizzeria", "VPS M · Wood-Fired" (the VPS code already says VPS)
  ['reseller', 'vps'].forEach((f) => { if (C[f]) C[f].plans.forEach((p) => { p.family = f; p.familyName = FAMILY_NAMES[f]; p.title = `${/^VPS/.test(p.code) ? '' : FAMILY_NAMES[f] + ' '}${p.code} · ${p.name}`; }); });
  // "Up to <b>2 GB</b> RAM", "<b>2</b> snapshots" from a reseller/VPS spec row
  const serverSpec = (p, r) => { const v = p.specs[r.key]; return `${r.before || ''}<b>${esc(v)}</b>${r.after || ''}${r.plural && v !== '1' ? r.plural : ''}`; };
  const webPlan = (id) => (C.web ? C.web.plans.find((p) => p.id === id) : undefined);
  const webDeposit = (p) => Math.round(p.price * C.web.deposit);
  const serverPlan = (id) => ['reseller', 'vps'].map((f) => (C[f] ? C[f].plans.find((p) => p.id === id) : undefined)).find(Boolean);

  function planPrice(p, cycleId) {
    const c = cycle(cycleId);
    if (c.months === 1) return p.monthly;
    return round10(p.yearly * (c.months / 12) * (1 - (c.save || 0)));
  }
  function addonPrice(a, cycleId) {
    const c = cycle(cycleId);
    if (c.months === 1) return round10(a.yearly * 1.2 / 12);
    return round10(a.yearly * (c.months / 12) * (1 - (c.save || 0)));
  }
  function domainPrice(t, action, years) {
    const x = typeof t === 'string' ? tld(t) : t;
    if (!x) return 0;
    if (action === 'transfer') return x.transfer;
    return x.register + Math.max(0, (years || 1) - 1) * x.renew;
  }
  // What a plan costs per month on a given cycle, for "works out at" lines.
  const perMonth = (p, cycleId) => round10(planPrice(p, cycleId) / cycle(cycleId).months);

  /* ---------- currency ---------- */
  let currency = store.get('pth.currency', 'KES');
  if (!C.currencies.some((c) => c.code === currency)) currency = 'KES';
  function money(kes, opts = {}) {
    const cur = C.currencies.find((c) => c.code === currency);
    const value = kes / cur.rate;
    const digits = cur.code === 'KES' ? 0 : (value < 100 ? 2 : 0);
    const n = new Intl.NumberFormat('en-KE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
    return (opts.approx && cur.code !== 'KES' ? '≈ ' : '') + cur.symbol + n;
  }
  const kes = (n) => 'KSh ' + new Intl.NumberFormat('en-KE').format(n);
  function setCurrency(code) {
    currency = code; store.set('pth.currency', code);
    $$('[data-currency-select]').forEach((s) => { s.value = code; });
    document.dispatchEvent(new CustomEvent('pth:currency'));
  }
  function bindCurrency() {
    $$('[data-currency-select]').forEach((s) => {
      s.innerHTML = C.currencies.map((c) => `<option value="${c.code}">${c.code}</option>`).join('');
      s.value = currency;
      s.addEventListener('change', () => setCurrency(s.value));
    });
  }

  /* ---------- cart ---------- */
  const CART_KEY = 'pth.cart.v1';
  let cart = store.get(CART_KEY, { items: [] });
  if (!cart || !Array.isArray(cart.items)) cart = { items: [] };
  const uid = () => Math.random().toString(36).slice(2, 9);
  function saveCart() { store.set(CART_KEY, cart); updateBadges(); document.dispatchEvent(new CustomEvent('pth:cart')); }
  function addItem(item) { item.uid = item.uid || uid(); cart.items.push(item); saveCart(); return item.uid; }
  function removeItem(id) {
    // removing a plan also removes the domain bought with it
    cart.items = cart.items.filter((i) => i.uid !== id && i.for !== id);
    saveCart();
  }
  function updateItem(id, patch) { const it = cart.items.find((i) => i.uid === id); if (it) { Object.assign(it, patch); saveCart(); } }
  function clearCart() { cart = { items: [] }; saveCart(); }
  /* ---------- free domain with shared hosting ---------- */
  // "free": the plan includes this extension free for a year on this billing period;
  // "yearly": it would be free on yearly billing or longer; "": not included.
  function freeDomainStatus(p, cycleId, t, action) {
    if (!p || !p.freeTlds || action !== 'register' || !p.freeTlds.includes(t)) return '';
    return cycle(cycleId).months >= (C.freeDomainMonths || 12) ? 'free' : 'yearly';
  }
  const hostFor = (i) => (i.for ? cart.items.find((x) => x.uid === i.for && x.type === 'hosting') : undefined);
  const domainStatus = (i) => { const h = i.type === 'domain' && hostFor(i); return h ? freeDomainStatus(plan(h.plan), h.cycle, i.tld, i.action) : ''; };
  const domainFreeNow = (i) => domainStatus(i) === 'free';
  // ".co.ke", ".co.ke or .com", ".co.ke, .com or .org"
  const orList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}` : xs[0] || '');
  const hasDomain = (name) => cart.items.some((i) => i.type === 'domain' && i.name === name);
  function itemPrice(i) {
    if (i.type === 'hosting') {
      const p = plan(i.plan); if (!p) return 0;
      return planPrice(p, i.cycle) + (i.addons || []).reduce((s, a) => s + (addon(a) ? addonPrice(addon(a), i.cycle) : 0), 0);
    }
    if (i.type === 'domain') { const full = domainPrice(i.tld, i.action, i.years); return domainFreeNow(i) ? full - tld(i.tld).register : full; }
    // Pizza POS: the one-time setup plus the first month is due when ordering
    if (i.type === 'pos') { const p = posPlan(i.plan); return p ? p.setup + p.monthly : 0; }
    if (i.type === 'server') { const p = serverPlan(i.plan); return p ? p.setup + p.monthly : 0; }
    if (i.type === 'web') { const p = webPlan(i.plan); return p ? webDeposit(p) : 0; }
    return 0;
  }
  const cartTotal = () => cart.items.reduce((s, i) => s + itemPrice(i), 0);
  // What Pizza POS costs each month after the first
  const monthlyOf = (i) => { const p = i.type === 'pos' ? posPlan(i.plan) : i.type === 'server' ? serverPlan(i.plan) : null; return p ? p.monthly : 0; };
  const cartMonthly = () => cart.items.reduce((s, i) => s + monthlyOf(i), 0);
  // website balance still to pay after the deposit
  const cartBalance = () => cart.items.reduce((s, i) => { const p = i.type === 'web' && webPlan(i.plan); return s + (p ? p.price - webDeposit(p) : 0); }, 0);
  function updateBadges() {
    const n = cart.items.length;
    $$('[data-cart-count]').forEach((b) => { b.textContent = n; b.hidden = n === 0; });
  }

  /* ---------- domain names ---------- */
  const TLDS_BY_LENGTH = C.tlds.map((t) => t.tld).sort((a, b) => b.length - a.length);
  // Turns "https://www.My Shop.co.ke/" into { sld: 'myshop', tld: '.co.ke' } (tld may be null).
  function parseDomain(input) {
    let s = String(input || '').trim().toLowerCase();
    s = s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0].replace(/\s+/g, '');
    if (!s) return null;
    let t = TLDS_BY_LENGTH.find((x) => s.endsWith(x) && s.length > x.length);
    let sld = t ? s.slice(0, -t.length) : s;
    if (!t && sld.includes('.')) { const parts = sld.split('.'); sld = parts[0]; t = '.' + parts.slice(1).join('.'); }
    sld = sld.replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '').slice(0, 63);
    if (!sld) return null;
    return { sld, tld: t || null };
  }
  const validLabel = (l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l);

  // Is a domain registered? DNS first (any extension), then the registry's RDAP to confirm.
  const lookups = new Map();
  async function timedFetch(url, ms, init) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    try { return await fetch(url, Object.assign({ signal: ctl.signal, cache: 'no-store' }, init || {})); } finally { clearTimeout(t); }
  }
  async function dnsStatus(name) {
    const urls = [`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=NS`, `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=NS`];
    for (const u of urls) {
      try {
        const r = await timedFetch(u, 6000, { headers: { accept: 'application/dns-json' } });
        if (!r.ok) continue;
        const j = await r.json();
        if (j.Status === 3) return 'nxdomain';
        if (j.Status === 0) return 'exists';
      } catch (e) { /* try the next resolver */ }
    }
    return 'unknown';
  }
  async function rdapStatus(name) {
    try {
      const r = await timedFetch(`https://rdap.org/domain/${encodeURIComponent(name)}`, 7000, { headers: { accept: 'application/rdap+json' } });
      if (r.ok) return 'registered';
      if (r.status === 404) return 'free';
    } catch (e) { /* some registries don't allow browser lookups */ }
    return 'unknown';
  }
  function checkDomain(name) {
    if (lookups.has(name)) return lookups.get(name);
    const p = (async () => {
      const dns = await dnsStatus(name);
      if (dns === 'exists') return 'taken';
      const rdap = await rdapStatus(name);
      if (rdap === 'registered') return 'taken';
      if (dns === 'nxdomain' || rdap === 'free') return 'available';
      return 'unknown';
    })();
    lookups.set(name, p);
    return p;
  }

  /* ---------- links ---------- */
  const wa = (text) => `https://wa.me/${C.contact.whatsapp}?text=${encodeURIComponent(text)}`;
  const mail = (subject, body) => `mailto:${C.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const url = (path) => BASE + path;

  /* ---------- icons (stroke icons, 24px grid) ---------- */
  const ICONS = {
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 13h3M8 16h6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
    apps: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/>',
    backup: '<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/><path d="M12 8v4l3 2"/>',
    shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    refund: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/><path d="M12 7v10M9.5 9.5c0-1 1-1.5 2.5-1.5s2.5.6 2.5 1.7c0 2.6-5 1.3-5 4 0 1 1 1.8 2.5 1.8s2.5-.6 2.5-1.6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    cross: '<path d="M7 7l10 10M17 7 7 17"/>',
    cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    transfer: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    whatsapp: '<path d="M20 11.6a8.2 8.2 0 0 1-12.1 7.2L3.5 20l1.3-4.3A8.2 8.2 0 1 1 20 11.6z"/><path d="M9 8.6c.2-.5.6-.5.9-.5l.5.1c.2.1.3.3.4.6l.5 1.3c.1.2 0 .5-.1.6l-.5.6c-.1.1-.1.3 0 .5.5.9 1.4 1.8 2.4 2.3.2.1.4.1.5 0l.6-.7c.2-.2.4-.2.6-.1l1.3.6c.3.1.4.3.4.5 0 .5-.2 1.1-.7 1.4-.5.3-1.3.5-2.3.1a9.4 9.4 0 0 1-4.4-4c-.6-1-.6-1.9-.4-2.3z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    pos: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 8h4M7 11h2M14 8h3v4h-3z"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
    printer: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.2 2.4 3.5 5.2"/>',
    store: '<path d="M4 10v10h16V10M3 4h18l1 4a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2z"/><path d="M10 20v-5h4v5"/>',
    utensils: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.2 1.5-3.5 4.3-3.5 8H17"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'
  };
  const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
  function paintIcons(root = document) {
    $$('[data-icon]', root).forEach((el) => { if (!el.firstElementChild) el.innerHTML = icon(el.dataset.icon); });
  }

  /* ---------- page chrome: nav, menu, reveals, to-top ---------- */
  function chrome() {
    const nav = $('#nav'); const toTop = $('#toTop'); const progress = $('#scrollProgress');
    function onScroll() {
      const y = window.scrollY; const max = document.documentElement.scrollHeight - window.innerHeight;
      if (nav) nav.classList.toggle('scrolled', y > 30);
      if (progress) progress.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
      if (toTop) toTop.classList.toggle('show', y > 900);
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }));
    const burger = $('#navBurger'); const menu = $('#mobileMenu');
    if (burger && menu) {
      const setMenu = (open) => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-hidden', String(!open)); document.body.style.overflow = open ? 'hidden' : ''; };
      burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
      $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
    }
    const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    $$('.js-email').forEach((a) => { a.href = 'mailto:' + C.contact.email + '?subject=' + encodeURIComponent(a.dataset.subject || 'Pizza Technologies Hosting'); });
    $$('.js-wa').forEach((a) => { a.href = wa(a.dataset.text || 'Hello Pizza Technologies, I have a question about hosting.'); a.target = '_blank'; a.rel = 'noopener'; });
    revealAll(); paintIcons(); bindCurrency(); updateBadges();
  }
  let io = null;
  function revealAll(root = document) {
    const els = $$('[data-reveal]:not(.is-in)', root);
    if (!('IntersectionObserver' in window) || REDUCED) { els.forEach((el) => el.classList.add('is-in')); return; }
    if (!io) io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach((el) => io.observe(el));
  }

  // Domain search forms anywhere on the site send people to the domains page.
  function bindDomainForms() {
    $$('form[data-domain-search]').forEach((f) => {
      if (f.dataset.bound) return; f.dataset.bound = '1';
      f.addEventListener('submit', (e) => {
        if (f.dataset.domainSearch === 'local') return;
        e.preventDefault();
        const q = (f.querySelector('input[name="q"]') || {}).value || '';
        location.href = url('domains/?q=' + encodeURIComponent(q.trim()));
      });
    });
  }

  window.PTH = {
    C, $, $$, esc, REDUCED, BASE, store, url, wa, mail, icon, paintIcons, revealAll,
    cycle, plan, addon, tld, freeDomainStatus, hostFor, domainStatus, domainFreeNow, orList, posPlan, serverPlan, serverSpec, monthlyOf, webPlan, webDeposit, cartBalance, planPrice, addonPrice, domainPrice, perMonth, round10,
    money, kes, get currency() { return currency; }, setCurrency,
    get cart() { return cart; }, addItem, removeItem, updateItem, clearCart, hasDomain, itemPrice, cartTotal, cartMonthly, updateBadges,
    parseDomain, validLabel, checkDomain
  };

  document.addEventListener('DOMContentLoaded', () => { chrome(); bindDomainForms(); });
  window.addEventListener('storage', (e) => { if (e.key === CART_KEY) { cart = store.get(CART_KEY, { items: [] }); updateBadges(); document.dispatchEvent(new CustomEvent('pth:cart')); } });
})();
