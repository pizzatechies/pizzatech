/* =========================================================
   App icons: every app gets a branded monogram icon generated
   from its name, so a new listing needs no artwork. Set "icon"
   in data/apps.json to an image path to use real artwork.
   ========================================================= */

let uid = 0;

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// "TenantFlex" -> "TF", "Ke Vi Collection" -> "KV", "Aurex" -> "A"
export function monogramFor(app) {
  if (app.monogram) return app.monogram.slice(0, 2).toUpperCase();
  const words = app.name.split(/[\s&]+/).filter((w) => /^\p{Lu}/u.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  const caps = app.name.match(/\p{Lu}/gu) || [];
  if (caps.length >= 2) return (caps[0] + caps[1]).toUpperCase();
  return app.name.trim()[0].toUpperCase();
}

const PATTERNS = [
  // kente stripes
  () => '<path d="M0 78h100M0 86h100" stroke-width="3"/><path d="M12 78v8M30 78v8M48 78v8M66 78v8M84 78v8" stroke-width="2"/>',
  // dotted crust (echoes the logo ring)
  (c) => {
    let s = '';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      s += `<circle cx="${(50 + Math.cos(a) * 44).toFixed(1)}" cy="${(50 + Math.sin(a) * 44).toFixed(1)}" r="${i % 3 ? 1.4 : 2.2}" fill="${c}" stroke="none"/>`;
    }
    return s;
  },
  // concentric arcs
  () => '<circle cx="100" cy="100" r="30" stroke-width="1.6"/><circle cx="100" cy="100" r="44" stroke-width="1.6"/><circle cx="100" cy="100" r="58" stroke-width="1.6"/>',
  // diagonal weave
  () => '<path d="M-10 30L30 -10M-10 50L50 -10M-10 70L70 -10M-10 90L90 -10" stroke-width="1.4"/>',
  // slice
  (c) => `<path d="M50 8L86 92Q50 104 14 92Z" stroke-width="1.6"/><circle cx="44" cy="58" r="4" fill="${c}"/><circle cx="58" cy="72" r="3" fill="${c}"/>`,
];

export function appIcon(app, { label = true } = {}) {
  if (app.icon) {
    return `<img class="app-icon" src="${esc(app.icon)}" alt="${label ? esc(app.name) + ' icon' : ''}" loading="lazy">`;
  }
  const id = `ai${++uid}`;
  const h = hash(app.id || app.name);
  const accent = app.accent || '#e0b25a';
  const mono = monogramFor(app);
  const pattern = PATTERNS[h % PATTERNS.length](accent);
  // Syne is a wide face: keep two letters (and wide ones like M or W) clear of the edges.
  const size = mono.length > 1 ? (/[MW]/.test(mono) ? 27 : 31) : 48;
  const aria = label ? `role="img" aria-label="${esc(app.name)} icon"` : 'aria-hidden="true"';
  return `<svg class="app-icon" viewBox="0 0 100 100" ${aria} focusable="false">
  <defs>
    <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8e3a3"/><stop offset=".45" stop-color="${accent}"/><stop offset="1" stop-color="#b58232"/></linearGradient>
    <radialGradient id="${id}b" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#2a2117"/><stop offset=".6" stop-color="#140f12"/><stop offset="1" stop-color="#0b090e"/></radialGradient>
    <clipPath id="${id}c"><rect width="100" height="100" rx="23"/></clipPath>
  </defs>
  <g clip-path="url(#${id}c)">
    <rect width="100" height="100" fill="url(#${id}b)"/>
    <g fill="none" stroke="${accent}" opacity=".24">${pattern}</g>
    <text x="50" y="52" text-anchor="middle" dominant-baseline="central" font-family="Syne, 'Space Grotesk', sans-serif" font-weight="800" font-size="${size}" letter-spacing="-.5" fill="url(#${id}g)">${esc(mono)}</text>
  </g>
  <rect x=".5" y=".5" width="99" height="99" rx="22.5" fill="none" stroke="rgba(248,227,163,.28)"/>
</svg>`;
}

/* ---------- interface icons (24px stroke icons) ---------- */
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  external: '<path d="M7 17 17 7M8 7h9v9"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
  chat: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1L4 20Z"/><path d="M9 10.5c.3 1.8 2.2 3.8 4.5 4.5l1.3-1.3 2 .8"/>',
  bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  rocket: '<path d="M12 15c-1.5-1.5-3-3.5-3-3.5S11 4 19.5 4.5C20 13 12.5 15 12.5 15Z"/><path d="M9 11.5 5.5 11 8 8h4M12.5 15l.5 3.5L16 16v-4"/><path d="M6.5 16.5c-1 .5-2 2.5-2 3 .5 0 2.5-1 3-2"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6 0-3.7 3-5.6 3.8-9 2 1.2 3 3 3.2 4.8 1-.6 1.7-1.7 2-2.8 1.9 1.6 4 4.1 4 7 0 3.4-2.6 6-6.5 6Z"/>',
};

export function ui(name, cls = '') {
  return `<svg class="ui-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
}
