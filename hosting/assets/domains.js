/* Pizza Technologies Hosting: register and transfer domains (hosting/domains/). */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  const params = new URLSearchParams(location.search);
  let mode = params.get('a') === 'transfer' ? 'transfer' : 'register';
  let category = 'popular';
  let lastSearch = null; // { kind: 'register'|'transfer', domains: [...] }
  const results = $('#results');

  /* ---------- tabs ---------- */
  function setMode(m, push) {
    mode = m;
    $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === m)));
    $('#registerPanel').hidden = m !== 'register';
    $('#transferPanel').hidden = m !== 'transfer';
    $$('[data-tab-link]').forEach((a) => a.classList.toggle('active', a.dataset.tabLink === m));
    $('#crumbHere').textContent = m === 'transfer' ? 'Transfer a domain' : 'Register a domain';
    $('#dTitle').innerHTML = m === 'transfer' ? 'Bring your <em>domain</em> home.' : 'Find your <em>domain</em>.';
    $('#dSub').textContent = m === 'transfer'
      ? 'Move a domain you own from another registrar to Pizza Technologies, and keep it next to your hosting.'
      : "Type your business name or a few keywords to see what's available, from .co.ke to .com.";
    if (push) {
      const u = new URL(location.href);
      if (m === 'transfer') u.searchParams.set('a', 'transfer'); else u.searchParams.delete('a');
      history.replaceState(null, '', u);
    }
    if (!lastSearch || lastSearch.kind !== m) results.innerHTML = '';
  }
  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.tab, true)));

  /* ---------- result rows ---------- */
  const STATUS = {
    checking: '<span class="st st-wait"><i></i> Checking…</span>',
    available: `<span class="st st-ok">${icon('check')} Available</span>`,
    taken: `<span class="st st-no">${icon('cross')} Taken</span>`,
    unknown: `<span class="st st-unk">${icon('info')} We'll confirm</span>`
  };
  function actionFor(name, t, status, kind) {
    if (P.hasDomain(name)) return `<a class="btn btn-ghost btn-sm in-cart" href="${P.url('cart/')}">${icon('check')}<span>In cart</span></a>`;
    if (kind === 'transfer') {
      if (status === 'available') return `<button class="btn btn-ghost btn-sm" type="button" data-switch-register="${esc(name)}"><span>Register it instead</span></button>`;
      if (status === 'checking') return '';
      return `<button class="btn btn-primary btn-sm" type="button" data-add="${esc(name)}" data-action="transfer"><span>Add transfer</span>${icon('cart')}</button>`;
    }
    if (status === 'taken') return `<button class="btn btn-ghost btn-sm" type="button" data-transfer="${esc(name)}"><span>Yours? Transfer it</span></button>`;
    if (status === 'checking') return '';
    return `<button class="btn btn-primary btn-sm" type="button" data-add="${esc(name)}" data-action="register"><span>Add to cart</span>${icon('cart')}</button>`;
  }
  function priceFor(t, kind) {
    const x = P.tld(t);
    if (!x) return '';
    const p = kind === 'transfer' ? x.transfer : x.register;
    const renew = x.renew !== p ? `<small>renews at ${money(x.renew)}</small>` : '<small>per year</small>';
    return `<span class="r-price"><b>${money(p)}</b>${renew}</span>`;
  }
  function rowHTML(d, kind, primary) {
    const x = P.tld(d.tld);
    const note = x && (x.note || x.docs) ? `<span class="r-note">${icon('doc')} ${esc(x.note || 'Needs documents')}</span>` : '';
    return `<div class="r-row${primary ? ' r-primary' : ''}" data-name="${esc(d.name)}">
      <span class="r-name"><b>${esc(d.sld)}</b>${esc(d.tld)}</span>
      <span class="r-status">${STATUS[d.status]}</span>
      ${note}
      ${d.status === 'taken' && kind === 'register' ? '' : priceFor(d.tld, kind)}
      <span class="r-act">${actionFor(d.name, d.tld, d.status, kind)}</span>
    </div>`;
  }
  function paint() {
    if (!lastSearch) return;
    const { kind, domains, heading, message } = lastSearch;
    const [first, ...rest] = domains;
    let html = '';
    if (message) html += `<p class="r-msg">${message}</p>`;
    if (first) {
      let lead = '';
      if (kind === 'register') {
        if (first.status === 'available') lead = `<p class="r-lead ok">${icon('check')} Good news: <b>${esc(first.name)}</b> is available.</p>`;
        else if (first.status === 'taken') lead = `<p class="r-lead no">${icon('cross')} <b>${esc(first.name)}</b> is already registered. Try one of these instead, or transfer it if it's yours.</p>`;
        else if (first.status === 'unknown') lead = `<p class="r-lead">${icon('info')} We couldn't check <b>${esc(first.name)}</b> right now. Add it and we'll confirm with the registry before we register it.</p>`;
      } else {
        if (first.status === 'taken') lead = `<p class="r-lead ok">${icon('check')} <b>${esc(first.name)}</b> is registered and can be transferred. The transfer price includes a year on most extensions.</p>`;
        else if (first.status === 'available') lead = `<p class="r-lead no">${icon('cross')} <b>${esc(first.name)}</b> isn't registered yet, so there's nothing to transfer. You can register it instead.</p>`;
        else if (first.status === 'unknown') lead = `<p class="r-lead">${icon('info')} We couldn't check <b>${esc(first.name)}</b> right now. Add the transfer and we'll confirm it with you.</p>`;
      }
      html += lead + `<div class="r-list">${rowHTML(first, kind, true)}</div>`;
    }
    if (rest.length) html += `<h3 class="r-h">${esc(heading || 'More options')}</h3><div class="r-list">${rest.map((d) => rowHTML(d, kind, false)).join('')}</div>`;
    results.innerHTML = html;
  }

  function lookup(list) {
    list.forEach((d) => {
      P.checkDomain(d.name).then((s) => { d.status = s; paint(); });
    });
  }

  function searchRegister(q) {
    const parsed = P.parseDomain(q);
    if (!parsed || !P.validLabel(parsed.sld)) { lastSearch = { kind: 'register', domains: [], message: 'Type a name using letters, numbers and hyphens, like <b>mybusiness</b> or <b>mybusiness.co.ke</b>.' }; paint(); return; }
    let message = '';
    let primaryTld = parsed.tld;
    if (primaryTld && !P.tld(primaryTld)) { message = `We don't sell <b>${esc(primaryTld)}</b> domains yet. Here are extensions we do have:`; primaryTld = null; }
    if (!primaryTld) primaryTld = params.get('tld') && P.tld(params.get('tld')) ? params.get('tld') : C.suggest[0];
    const tlds = [primaryTld, ...C.suggest.filter((t) => t !== primaryTld)];
    const domains = tlds.map((t) => ({ sld: parsed.sld, tld: t, name: parsed.sld + t, status: 'checking' }));
    lastSearch = { kind: 'register', domains, heading: 'Suggested for you', message };
    paint(); lookup(domains);
  }
  function searchTransfer(q) {
    const parsed = P.parseDomain(q);
    if (!parsed || !P.validLabel(parsed.sld) || !parsed.tld) { lastSearch = { kind: 'transfer', domains: [], message: 'Type the full domain you own, with its extension, like <b>mybusiness.co.ke</b>.' }; paint(); return; }
    if (!P.tld(parsed.tld)) { lastSearch = { kind: 'transfer', domains: [], message: `We can't take transfers of <b>${esc(parsed.tld)}</b> domains yet. <a class="inline" href="${P.wa('Hello Pizza Technologies, can you help me with my ' + parsed.sld + parsed.tld + ' domain?')}" target="_blank" rel="noopener">Ask us on WhatsApp</a> and we'll help.` }; paint(); return; }
    const d = { sld: parsed.sld, tld: parsed.tld, name: parsed.sld + parsed.tld, status: 'checking' };
    lastSearch = { kind: 'transfer', domains: [d] };
    paint(); lookup([d]);
  }

  $('#registerForm').addEventListener('submit', (e) => { e.preventDefault(); searchRegister($('#registerInput').value); });
  $('#transferForm').addEventListener('submit', (e) => { e.preventDefault(); searchTransfer($('#transferInput').value); });

  results.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) {
      const name = add.dataset.add; const parsed = P.parseDomain(name);
      if (!P.hasDomain(name)) P.addItem({ type: 'domain', action: add.dataset.action, name, tld: parsed.tld, years: 1 });
      paint(); return;
    }
    const tr = e.target.closest('[data-transfer]');
    if (tr) { setMode('transfer', true); $('#transferInput').value = tr.dataset.transfer; searchTransfer(tr.dataset.transfer); $('#transferInput').focus({ preventScroll: true }); return; }
    const rg = e.target.closest('[data-switch-register]');
    if (rg) { setMode('register', true); $('#registerInput').value = rg.dataset.switchRegister; searchRegister(rg.dataset.switchRegister); }
  });

  /* ---------- featured + price table ---------- */
  function renderFeatured() {
    const f = $('#featuredTlds'); if (!f) return;
    f.innerHTML = C.tlds.filter((x) => x.featured).map((x) => `<button type="button" class="tld-card" data-pick="${esc(x.tld)}">
      <span class="tld-name">${esc(x.tld)}</span><span class="tld-price"><b>${money(x.register)}</b>/yr</span>
      <span class="tld-renew">Renews at ${money(x.renew)}/yr</span><span class="tld-go">Search ${esc(x.tld)} ${icon('arrow')}</span></button>`).join('');
  }
  function renderChips() {
    const box = $('#catChips');
    box.innerHTML = C.tldCategories.map((c) => {
      const n = C.tlds.filter((x) => x.cats.includes(c.id)).length;
      return n ? `<button type="button" role="tab" aria-selected="${c.id === category}" data-cat="${c.id}">${esc(c.label)} <small>${n}</small></button>` : '';
    }).join('') + `<button type="button" role="tab" aria-selected="${category === 'all'}" data-cat="all">All <small>${C.tlds.length}</small></button>`;
  }
  const BADGE = { hot: 'Hot', new: 'New', sale: 'Sale' };
  function renderTable() {
    const rows = C.tlds.filter((x) => category === 'all' || x.cats.includes(category));
    $('#tldTable tbody').innerHTML = rows.map((x) => `<tr>
      <th scope="row"><span class="t-tld">${esc(x.tld)}</span>${x.badge ? `<span class="badge b-${x.badge}">${BADGE[x.badge]}</span>` : ''}${x.docs ? `<span class="badge b-doc" title="${esc(x.note || 'Needs documents')}">Docs</span>` : ''}</th>
      <td><b>${money(x.register)}</b><small>1 year</small></td>
      <td>${money(x.transfer)}<small>1 year</small></td>
      <td>${money(x.renew)}<small>1 year</small></td>
      <td><button type="button" class="btn btn-ghost btn-sm" data-pick="${esc(x.tld)}"><span>Search</span></button></td></tr>`).join('');
  }
  $('#catChips').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; category = b.dataset.cat; renderChips(); renderTable(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    const t = b.dataset.pick;
    setMode('register', true);
    const input = $('#registerInput');
    const current = P.parseDomain(input.value);
    input.value = current ? current.sld + t : '';
    input.placeholder = 'yourbusiness' + t;
    const u = new URL(location.href); u.searchParams.set('tld', t); history.replaceState(null, '', u);
    params.set('tld', t);
    window.scrollTo({ top: 0, behavior: P.REDUCED ? 'auto' : 'smooth' });
    if (current) searchRegister(input.value); else input.focus({ preventScroll: true });
  });

  /* ---------- the cart bar ---------- */
  function cartBar() {
    const bar = $('#cartBar'); const n = P.cart.items.length;
    bar.hidden = n === 0;
    $('#cartBarTotal').textContent = money(P.cartTotal(), { approx: true });
    document.body.classList.toggle('has-cart-bar', n > 0);
  }

  function repaintPrices() { renderFeatured(); renderTable(); paint(); cartBar(); const fp = $('[data-from-price]'); if (fp) fp.textContent = money(Math.min(...C.plans.map((p) => p.yearly))); }
  document.addEventListener('pth:currency', repaintPrices);
  document.addEventListener('pth:cart', () => { paint(); cartBar(); });

  setMode(mode, false);
  renderChips(); repaintPrices();
  const q = params.get('q'); const t = params.get('tld');
  if (t && P.tld(t)) $('#registerInput').placeholder = 'yourbusiness' + t;
  if (q) {
    if (mode === 'transfer') { $('#transferInput').value = q; searchTransfer(q); }
    else { $('#registerInput').value = q; searchRegister(q); }
  }
})();
