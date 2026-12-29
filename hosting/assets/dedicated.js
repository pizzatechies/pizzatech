/* Dedicated servers (hosting/dedicated/): the customer picks each part, the build
   sheet and the server in the hero follow along, and "Request a quote" sends the
   build to us on WhatsApp or by email. No prices: we reply with a quote.
   The parts on offer live in catalog.js (PTH_CATALOG.dedicated). */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon } = P;
  const D = C.dedicated; if (!D) return;
  const DRAFT = 'pth.dedicatedDraft';

  // the build: group key -> option index
  const saved = P.store.get(DRAFT, {});
  const pick = {};
  D.groups.forEach((g) => { const v = saved[g.key]; pick[g.key] = Number.isInteger(v) && v >= 0 && v < g.options.length ? v : g.def; });
  const val = (k) => { const g = D.groups.find((x) => x.key === k); return g.options[pick[k]]; };

  const d = new Date();
  const quoteId = `PTQ-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-` +
    Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

  /* ---------- the picker ---------- */
  function renderGroups() {
    $('#dqGroups').innerHTML = D.groups.map((g, gi) => `
      <fieldset class="dq-group" data-reveal style="--d:${((gi % 3) * 0.05).toFixed(2)}s">
        <legend><span class="dq-no">${String(gi + 1).padStart(2, '0')}</span> ${esc(g.label)}</legend>
        <div class="dq-opts" role="radiogroup" aria-label="${esc(g.label)}">
          ${g.options.map((o, i) => `<button type="button" role="radio" aria-checked="${pick[g.key] === i}" data-group="${g.key}" data-opt="${i}">${esc(o)}${g.hints ? `<small>${esc(g.hints[i])}</small>` : ''}</button>`).join('')}
        </div>
        ${g.note ? `<p class="fine">${esc(g.note)}</p>` : ''}
      </fieldset>`).join('');
    $$('#dqGroups [data-group]').forEach((b) => b.addEventListener('click', () => {
      pick[b.dataset.group] = +b.dataset.opt;
      $$(`#dqGroups [data-group="${b.dataset.group}"]`).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      P.store.set(DRAFT, pick);
      update();
    }));
  }

  /* ---------- build sheet, hero server and the message ---------- */
  function message() {
    const f = $('#dqForm').elements;
    const L = ["Hello Pizza Technologies, I'd like a quote for a dedicated server.", '', `Quote request ${quoteId}`];
    D.groups.forEach((g) => L.push(`• ${g.label}: ${val(g.key)}`));
    if (f.notes.value.trim()) L.push(`Notes: ${f.notes.value.trim()}`);
    L.push('', `Name: ${f.name.value.trim()}`);
    if (f.company.value.trim()) L.push(`Company: ${f.company.value.trim()}`);
    if (f.contact.value.trim()) L.push(`Phone or email: ${f.contact.value.trim()}`);
    return L.join('\n');
  }
  function drives() {
    const n = (val('storage').match(/(\d+) ×/g) || []).reduce((s, m) => s + parseInt(m, 10), 0);
    return n || 2;
  }
  function update() {
    $('#dqSheet').innerHTML = D.groups.map((g) => `<div class="sum-row"><span>${esc(g.label)}</span><b>${esc(val(g.key))}</b></div>`).join('');
    // hero: lit drive bays and the spec readout
    const n = drives();
    $$('#duBays i').forEach((b, i) => b.classList.toggle('on', i < n));
    $('#duSpec').innerHTML = [['CPU', val('cpu')], ['RAM', val('ram')], ['Disks', val('storage')], ['Port', val('port')], ['OS', val('os')], ['Care', val('managed')]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    const text = message();
    $('#dqWa').href = P.wa(text);
    $('#dqMail').href = P.mail('Dedicated server quote ' + quoteId, text);
  }

  /* ---------- sending ---------- */
  function valid() {
    const name = $('#dqForm').elements.name;
    const ok = !!name.value.trim();
    name.closest('.f').classList.toggle('bad', !ok);
    $('#dqError').hidden = ok;
    if (!ok) name.focus();
    return ok;
  }
  function sent(how) {
    $('#dqDone').hidden = false;
    $('#dqDone').innerHTML = `${icon('check')}<span>Your request <b>${esc(quoteId)}</b> is ready${how === 'mail' ? ' in your email app' : ' in WhatsApp'}. Send it and we'll reply with a price, setup fee and ready date.</span>`;
  }
  function bindSend() {
    $('#dqWa').addEventListener('click', (e) => { update(); if (!valid()) { e.preventDefault(); return; } sent('wa'); });
    $('#dqMail').addEventListener('click', (e) => { update(); if (!valid()) { e.preventDefault(); return; } sent('mail'); });
    $('#dqForm').addEventListener('input', () => { update(); if ($('#dqForm').elements.name.value.trim()) { $('#dqForm').elements.name.closest('.f').classList.remove('bad'); $('#dqError').hidden = true; } });
    $('#dqForm').addEventListener('submit', (e) => e.preventDefault());
    $('#dqReset').addEventListener('click', () => { D.groups.forEach((g) => { pick[g.key] = g.def; }); P.store.set(DRAFT, pick); renderGroups(); P.revealAll(); update(); });
  }

  const vpsFrom = () => { const el = $('[data-vps-from]'); if (el && C.vps) el.textContent = P.money(Math.min(...C.vps.plans.map((p) => p.monthly))); };
  window.addEventListener('pth:currency', vpsFrom);
  vpsFrom();
  $('#dqId').textContent = quoteId;
  renderGroups(); bindSend(); update(); P.revealAll();
})();
