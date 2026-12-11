#!/usr/bin/env node
/* Checks the App Store catalogue (apps/data/apps.json) before it goes live.
   Run from the website's root folder:  node apps/scripts/validate.mjs
   Exits with code 1 and a list of problems if anything is wrong. */

import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STATUSES = ['live', 'preview', 'ready', 'development', 'coming'];
// Folders the store itself uses; a hosted app can't take these names.
const RESERVED_IDS = ['assets', 'data', 'scripts'];
const SCREENSHOT_KINDS = ['desktop', 'phone'];
const problems = [];
const warn = [];

let data;
try {
  data = JSON.parse(readFileSync(join(root, 'data/apps.json'), 'utf8'));
} catch (e) {
  console.error(`✗ data/apps.json is not valid JSON:\n  ${e.message}`);
  process.exit(1);
}

const cats = new Set();
for (const [i, c] of (data.categories || []).entries()) {
  const where = `categories[${i}]`;
  if (!c.id || !/^[a-z0-9-]+$/.test(c.id)) problems.push(`${where}: "id" must be lowercase letters, numbers and dashes`);
  if (!c.label) problems.push(`${where}: missing "label"`);
  if (cats.has(c.id)) problems.push(`${where}: duplicate category id "${c.id}"`);
  cats.add(c.id);
}

const isUrl = (u) => { try { return ['https:', 'http:'].includes(new URL(u).protocol); } catch { return false; } };
const localExists = (p) => existsSync(join(root, p.split(/[?#]/)[0]));

const ids = new Set();
if (!Array.isArray(data.apps) || data.apps.length === 0) problems.push('"apps" must be a non-empty list');

for (const [i, a] of (data.apps || []).entries()) {
  const where = `apps[${i}]${a.id ? ` (${a.id})` : ''}`;
  for (const f of ['id', 'name', 'tagline', 'category', 'status']) {
    if (!a[f] || typeof a[f] !== 'string') problems.push(`${where}: missing "${f}"`);
  }
  if (a.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) problems.push(`${where}: "id" must be lowercase letters, numbers and single dashes (it becomes the page address)`);
  if (RESERVED_IDS.includes(a.id)) problems.push(`${where}: "${a.id}" is used by the store itself; pick another id`);
  if (ids.has(a.id)) problems.push(`${where}: duplicate id "${a.id}"`);
  ids.add(a.id);
  if (a.category && !cats.has(a.category)) problems.push(`${where}: category "${a.category}" is not one of: ${[...cats].join(', ')}`);
  if (a.status && !STATUSES.includes(a.status)) problems.push(`${where}: status "${a.status}" is not one of: ${STATUSES.join(', ')}`);
  if (a.accent && !/^#[0-9a-f]{6}$/i.test(a.accent)) problems.push(`${where}: "accent" must be a hex colour like #e0b25a`);
  if (a.monogram && !/^[A-Za-z0-9]{1,2}$/.test(a.monogram)) problems.push(`${where}: "monogram" must be 1–2 letters`);
  for (const f of ['features', 'tags', 'platforms']) {
    if (a[f] !== undefined && (!Array.isArray(a[f]) || a[f].some((x) => typeof x !== 'string'))) problems.push(`${where}: "${f}" must be a list of text`);
  }
  if (a.version !== undefined && typeof a.version !== 'string') problems.push(`${where}: "version" must be text, like "1.2.0"`);
  if (a.icon && !isUrl(a.icon) && !localExists(a.icon)) problems.push(`${where}: icon file "${a.icon}" does not exist`);

  const checkLinks = (links, at) => {
    for (const [j, l] of (links || []).entries()) {
      if (!l.label || !l.url) { problems.push(`${at}: links[${j}] needs "label" and "url"`); continue; }
      if (isUrl(l.url)) {
        if (l.url.startsWith('http:')) warn.push(`${at}: links[${j}] uses http://; prefer https://`);
      } else if (!localExists(l.url.endsWith('/') ? l.url + 'index.html' : l.url)) {
        problems.push(`${at}: links[${j}] points to "${l.url}", which is not a web address or a file in this repo`);
      }
      if (l.sha256 && !/^[0-9a-f]{64}$/.test(l.sha256)) problems.push(`${at}: links[${j}].sha256 must be 64 lowercase hex characters`);
      if (l.short && l.short.length > 10) warn.push(`${at}: links[${j}].short is long; keep it to a word or two, like "Get"`);
    }
  };
  checkLinks(a.links, where);
  if (a.targets !== undefined && !Array.isArray(a.targets)) problems.push(`${where}: "targets" must be a list`);
  for (const [j, t] of (Array.isArray(a.targets) ? a.targets : []).entries()) {
    const at = `${where} targets[${j}]${t.name ? ` (${t.name})` : ''}`;
    if (!t.name) problems.push(`${at}: missing "name"`);
    if (t.features !== undefined && (!Array.isArray(t.features) || t.features.some((x) => typeof x !== 'string'))) problems.push(`${at}: "features" must be a list of text`);
    if (t.icon && !isUrl(t.icon) && !localExists(t.icon)) problems.push(`${at}: icon file "${t.icon}" does not exist`);
    checkLinks(t.links, at);
  }
  for (const [j, s] of (a.screenshots || []).entries()) {
    if (!s.src) { problems.push(`${where}: screenshots[${j}] needs "src"`); continue; }
    if (!isUrl(s.src) && !localExists(s.src)) problems.push(`${where}: screenshot "${s.src}" does not exist`);
    if (s.kind && !SCREENSHOT_KINDS.includes(s.kind)) problems.push(`${where}: screenshots[${j}].kind must be "desktop" or "phone"`);
    if (!s.alt) warn.push(`${where}: screenshots[${j}] has no "alt" text`);
  }
  if (a.cta && (!a.cta.label || !a.cta.message)) problems.push(`${where}: "cta" needs "label" and "message"`);
  if (a.status === 'live' && !(a.links || []).length && !a.statusLabel) warn.push(`${where}: live app has no links, so visitors can only message you about it`);
}

for (const w of warn) console.warn(`! ${w}`);
if (problems.length) {
  console.error(`✗ ${problems.length} problem${problems.length > 1 ? 's' : ''} in data/apps.json:`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`✓ data/apps.json is valid: ${data.apps.length} apps in ${cats.size} categories.`);
