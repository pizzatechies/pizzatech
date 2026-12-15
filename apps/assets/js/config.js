/* =========================================================
   Store settings — edit these to change contacts and links.
   The app catalogue itself lives in data/apps.json.
   ========================================================= */

export const CONFIG = {
  storeName: 'Pizza Technologies App Store',

  // The main company website, relative to this page. Every "Pizza Technologies" link points here.
  mainSite: '../',

  // The store's public address. The page generator (scripts/build-pages.mjs) uses it for the
  // addresses search engines and link previews see; it ends with a slash.
  storeUrl: 'https://pizzatechnologies.dpdns.org/apps/',

  // WhatsApp number in international format, digits only (no +, no spaces).
  whatsapp: '254184585411',

  email: 'pizzatechnologies254@gmail.com',
};

// Status values an app can have in data/apps.json, in display order.
export const STATUSES = {
  live:        { label: 'Live',            short: 'Live' },
  preview:     { label: 'Preview live',    short: 'Preview' },
  ready:       { label: 'Ready to deploy', short: 'Ready' },
  development: { label: 'In development',  short: 'In dev' },
  coming:      { label: 'Coming soon',     short: 'Soon' },
};
