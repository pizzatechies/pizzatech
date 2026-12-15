/* Download page: latest release from GitHub, per-OS commands, copy buttons */
(function () {
  'use strict';
  const { $, $$ } = window.PT;
  const REPO = 'pizzatechies/Pizza-Os';
  const API = `https://api.github.com/repos/${REPO}/releases/latest`;
  const RELEASES = `https://github.com/${REPO}/releases`;

  /* ---------- toast ---------- */
  const toast = $('#toast');
  let toastTimer;
  function say(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.toggle('show', false), 1800);
  }

  /* ---------- which computer: Windows, macOS or Linux ---------- */
  const tabs = $$('.os-tabs button');
  function setOS(os) {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.os === os)));
    $$('[data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(os); });
  }
  tabs.forEach((b) => b.addEventListener('click', () => setOS(b.dataset.os)));
  const ua = navigator.userAgent;
  const isMac = /Mac/.test(ua) && !/iPhone|iPad/.test(ua);
  const isLinux = /Linux|X11/.test(ua) && !/Android/.test(ua);
  setOS(isMac ? 'mac' : isLinux ? 'linux' : 'win');

  /* ---------- copy buttons ---------- */
  $$('.cmd .copy').forEach((btn) => btn.addEventListener('click', () => {
    const text = $('code', btn.parentElement).textContent.trim();
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard')))
      .then(() => say('Copied'), () => say('Select the text and copy it'));
  }));

  /* ---------- the latest release ---------- */
  const fmt = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : Math.round(n / 1e6) + ' MB');
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';

  function fileLink(href, title, sub) {
    const a = el('a', 'dl-file primary');
    a.href = href;
    a.innerHTML = ICON;
    const s = el('span');
    s.append(el('b', null, title), el('small', null, sub));
    a.append(s);
    return a;
  }

  function fillCommands(iso, parts) {
    const set = (k, v) => $$(`[data-cmd="${k}"]`).forEach((e) => { e.textContent = v; });
    set('join-win', `copy /b ${parts.join('+')} ${iso}`);
    set('join-unix', `cat ${iso}.part* > ${iso}`);
    set('sha-win', `certutil -hashfile ${iso} SHA256`);
    set('sha-mac', `shasum -a 256 ${iso}`);
    set('sha-linux', `sha256sum ${iso}`);
    set('dd', `sudo dd if=${iso} of=/dev/sdX bs=4M status=progress conv=fsync`);
  }

  const partNo = (a) => Number(a.name.match(/(\d+)$/)[1]);

  function showRelease(rel) {
    const parts = rel.assets.filter((a) => /\.iso\.part\d+$/.test(a.name)).sort((a, b) => partNo(a) - partNo(b));
    if (!parts.length) throw new Error('no ISO parts in the release');
    const sums = rel.assets.find((a) => a.name === 'SHA256SUMS');
    const iso = parts[0].name.replace(/\.part\d+$/, '');
    const version = rel.tag_name.replace(/^v/, '');
    const total = parts.reduce((n, a) => n + a.size, 0);
    const date = new Date(rel.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

    $('#dlTitle').textContent = `Pizza Technologies OS ${version}`;
    $('#dlMeta').textContent = `${fmt(total)} · ${parts.length} parts · released ${date}`;
    const body = $('#dlBody');
    body.textContent = '';
    parts.forEach((a, i) => body.append(fileLink(a.browser_download_url, `Download part ${i + 1} of ${parts.length}`, `${a.name} · ${fmt(a.size)}`)));
    const links = el('div', 'dl-links');
    if (sums) {
      const s = el('a', null, 'SHA256SUMS');
      s.href = sums.browser_download_url;
      links.append(s);
    }
    const notes = el('a', null, 'Release notes');
    notes.href = rel.html_url;
    const all = el('a', null, 'All releases');
    all.href = RELEASES;
    links.append(notes, all);
    body.append(links);

    const m = (rel.body || '').match(/joined ISO:\s*`([0-9a-f]{64})`/i);
    $('#isoSha').textContent = m ? m[1] : 'see SHA256SUMS (the first line)';
    fillCommands(iso, parts.map((a) => a.name));
  }

  function showWaiting() {
    $('#dlMeta').textContent = 'Coming very soon';
    const body = $('#dlBody');
    body.textContent = '';
    const w = el('div', 'dl-wait');
    w.append(el('b', null, 'The first public build is on its way.'));
    w.append(document.createTextNode('It is built from source on GitHub and will appear here by itself. You can also watch '));
    const a = el('a', null, 'the releases page');
    a.href = RELEASES;
    w.append(a, document.createTextNode('.'));
    body.append(w);
  }

  fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(showRelease)
    .catch(showWaiting);
})();
