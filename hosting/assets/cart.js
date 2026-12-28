/* Pizza Technologies Hosting: configure, cart, checkout and send (hosting/cart/).
   There is no payment on the site: the order is sent to us on WhatsApp or by
   email, and we reply with an invoice. */
(function () {
  'use strict';
  const P = window.PTH;
  const { C, $, $$, esc, icon, money } = P;
  const app = $('#cartApp');
  const ORDER_KEY = 'pth.lastOrder';
  const DRAFT_KEY = 'pth.checkoutDraft';
  const qs = () => new URLSearchParams(location.search);

  function go(query, push = true) {
    const u = new URL(location.href);
    u.search = query ? '?' + query : '';
    history[push ? 'pushState' : 'replaceState'](null, '', u);
    route();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  window.addEventListener('popstate', route);

  function setStep(step) {
    const order = ['cart', 'checkout', 'done'];
    const i = order.indexOf(step);
    $$('#stepper li').forEach((li) => {
      const j = order.indexOf(li.dataset.step);
      li.classList.toggle('done', j < i); li.classList.toggle('on', j === i);
      if (j === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  // "Websites" -> "websites", but keep "RAM", "NVMe SSD storage", "CPU cores"
  const soft = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

  /* =========================================================
     1. Configure a plan (cart/?a=add&pid=tier-4&cycle=annually)
     ========================================================= */
  function configure(pid) {
    // a shared-hosting tier, or a reseller/VPS plan (monthly + one-time setup)
    const p = P.plan(pid) || P.serverPlan(pid);
    if (!p) { go('', false); return; }
    const server = !p.tier;
    const q = qs();
    const st = {
      cycle: P.C.cycles.some((c) => c.id === q.get('cycle')) ? q.get('cycle') : C.defaultCycle,
      mode: 'register',
      domain: null,      // { name, sld, tld, status }
      wordpress: q.get('wp') === '1',
      addons: []
    };
    setStep('cart');
    const offered = server ? [] : C.addons.filter((a) => !(a.id === 'dedicated-ip' && p.extras.includes('ip')) && !(a.id === 'ssl-personal' && p.extras.includes('premiumssl')));
    const title = server ? p.title : `Tier ${p.tier} · ${p.name}`;
    const specs = server
      ? C[p.family].specRows.map((r) => `<li>${P.serverSpec(p, r)}</li>`).join('')
      : C.specRows.slice(0, 6).map((r) => `<li><b>${esc(p.specs[r.key])}</b> ${esc(p.specs[r.key] === '1' ? soft(r.label).replace(/s$/, '') : soft(r.label))}</li>`).join('');
    app.innerHTML = `
      <div class="cfg">
        <div class="cfg-main">
          <a class="back" href="${server ? `../${p.family}/#plans` : '../#plans'}">${icon('arrow', 'flip')} All plans</a>
          <h1 class="c-title">Configure <em>${esc(title)}</em></h1>
          <p class="c-sub">${esc(p.blurb)}</p>
          <ul class="cfg-specs">${specs}</ul>

          <section class="c-box">
            <h2 class="c-h"><span>1</span> Billing period</h2>
            <div class="cycle-cards" role="radiogroup" aria-label="Billing period" id="cfgCycles"></div>
          </section>

          <section class="c-box">
            <h2 class="c-h"><span>2</span> ${server ? (p.family === 'vps' ? "Your server's domain" : 'Your main domain') : 'Your domain'}</h2>
            ${!server && p.freeTlds ? `<p class="cfg-free">${icon('star')}<span>Includes a free <b>${esc(P.orList(p.freeTlds))}</b> domain for the first year when you pay yearly or longer.</span></p>` : ''}
            ${server ? `<p class="fine cfg-why">${p.family === 'vps' ? "We name your server after it, like server.yourbusiness.co.ke, and set up its DNS." : 'Your reseller account and your own nameservers are set up on this domain.'}</p>` : ''}
            <div class="seg" role="radiogroup" aria-label="Domain">
              <button type="button" role="radio" data-mode="register" aria-checked="true">Register a new domain</button>
              <button type="button" role="radio" data-mode="transfer" aria-checked="false">Transfer my domain</button>
              <button type="button" role="radio" data-mode="own" aria-checked="false">I already own one</button>
            </div>
            <form class="dsearch dsearch-cfg" id="cfgDomainForm" autocomplete="off">
              <span class="dsearch-ico">${icon('globe')}</span>
              <input id="cfgDomain" type="text" inputmode="url" spellcheck="false" placeholder="yourbusiness.co.ke" aria-label="Domain name">
              <button class="btn btn-primary btn-sm" type="submit" id="cfgCheck"><span>Check</span></button>
            </form>
            <div class="cfg-dres" id="cfgDomainResult" aria-live="polite"></div>
            <p class="fine" id="cfgDomainHelp"></p>
          </section>

          ${server ? '' : `<section class="c-box">
            <h2 class="c-h"><span>3</span> Options</h2>
            <label class="opt"><input type="checkbox" id="cfgWp" ${st.wordpress ? 'checked' : ''}><span class="opt-box"></span><span class="opt-text"><b>Install WordPress for me</b><small>Free. Your site is ready to edit when your account opens.</small></span><span class="opt-price">Free</span></label>
            ${offered.map((a) => `<label class="opt"><input type="checkbox" data-addon="${a.id}"><span class="opt-box"></span><span class="opt-text"><b>${esc(a.name)}</b><small>${esc(a.text)}</small></span><span class="opt-price" data-addon-price="${a.id}"></span></label>`).join('')}
          </section>`}
        </div>

        <aside class="summary" aria-label="Order summary">
          <div class="sum-card">
            <h2 class="sum-h">Order summary</h2>
            <div id="cfgSummary"></div>
            <p class="cfg-error" id="cfgError" role="alert" hidden></p>
            <button class="btn btn-primary btn-block" type="button" id="cfgContinue"><span>Add to cart</span>${icon('arrow')}</button>
            <label class="cur-inline cur-sum"><span>Currency</span><select class="select select-sm" data-currency-select aria-label="Currency"></select></label>
          </div>
        </aside>
      </div>`;
    bindCurrencyHere();

    const helps = {
      register: 'Type the name you want and press Check. We look it up live and confirm with the registry before we register it.',
      transfer: 'Type the domain you own. After you order, we ask for its transfer code privately.',
      own: "Type the domain you own. After you order, we send you our nameservers to enter at your registrar, or we can do it with you."
    };

    // is the domain being registered free with this plan on this billing period?
    const freeSt = () => (!server && st.domain && st.mode === 'register' ? P.freeDomainStatus(p, st.cycle, st.domain.tld, 'register') : '');
    function renderCycles() {
      if (server) {
        $('#cfgCycles').innerHTML = `<button type="button" role="radio" aria-checked="true" data-cycle="monthly"><span class="cc-label">Monthly</span><b>${money(p.monthly)}</b><span class="cc-per">+ ${money(p.setup)} one-time setup</span></button>`;
        return;
      }
      $('#cfgCycles').innerHTML = C.cycles.map((c) => {
        const price = P.planPrice(p, c.id);
        return `<button type="button" role="radio" aria-checked="${c.id === st.cycle}" data-cycle="${c.id}">
          <span class="cc-label">${esc(c.label)}</span><b>${money(price)}</b>
          <span class="cc-per">${c.months === 1 ? 'billed monthly' : `${money(P.perMonth(p, c.id))}/mo`}</span>
          ${c.save ? `<span class="cc-save">save ${Math.round(c.save * 100)}%</span>` : ''}</button>`;
      }).join('');
      $$('#cfgCycles [data-cycle]').forEach((b) => b.addEventListener('click', () => {
        st.cycle = b.dataset.cycle; renderCycles(); renderAddonPrices(); renderSummary();
        if (st.domain && st.mode === 'register' && st.domain.status === 'available') showDomain('available');
      }));
    }
    function renderAddonPrices() {
      $$('[data-addon-price]').forEach((el) => { const a = P.addon(el.dataset.addonPrice); el.textContent = '+' + money(P.addonPrice(a, st.cycle)); });
    }
    function setMode(m) {
      st.mode = m; st.domain = null;
      $$('.seg [data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === m)));
      $('#cfgDomainHelp').textContent = helps[m];
      $('#cfgCheck span').textContent = m === 'own' ? 'Use this' : 'Check';
      $('#cfgDomainResult').innerHTML = '';
      renderSummary();
    }
    function domainLine() {
      if (!st.domain) return '';
      const d = st.domain; const x = P.tld(d.tld);
      if (st.mode === 'own') return `<div class="sum-row"><span>${esc(d.name)}<small>Your domain, pointed here</small></span><b>${money(0)}</b></div>`;
      if (!x) return '';
      const price = st.mode === 'transfer' ? x.transfer : x.register;
      const f = freeSt();
      if (f === 'free') return `<div class="sum-row"><span>${esc(d.name)}<small>Domain registration, 1 year · free with this plan</small></span><b>Free</b></div>`;
      return `<div class="sum-row"><span>${esc(d.name)}<small>${st.mode === 'transfer' ? 'Domain transfer, 1 year' : 'Domain registration, 1 year'}${f === 'yearly' ? ' · free if you pay yearly' : ''}</small></span><b>${money(price)}</b></div>`;
    }
    function total() {
      let t = server ? p.setup + p.monthly : P.planPrice(p, st.cycle) + st.addons.reduce((s, id) => s + P.addonPrice(P.addon(id), st.cycle), 0);
      if (st.domain && st.mode !== 'own' && freeSt() !== 'free') { const x = P.tld(st.domain.tld); if (x) t += st.mode === 'transfer' ? x.transfer : x.register; }
      return t;
    }
    function renderSummary() {
      const c = P.cycle(st.cycle);
      const head = server
        ? `<div class="sum-row"><span>${esc(title)}<small>One-time setup</small></span><b>${money(p.setup)}</b></div>
           <div class="sum-row"><span>First month</span><b>${money(p.monthly)}</b></div>`
        : `<div class="sum-row"><span>Tier ${p.tier} · ${esc(p.name)}<small>Hosting, ${esc(c.label.toLowerCase())}</small></span><b>${money(P.planPrice(p, st.cycle))}</b></div>`;
      $('#cfgSummary').innerHTML = `
        ${head}
        ${domainLine()}
        ${st.addons.map((id) => { const a = P.addon(id); return `<div class="sum-row"><span>${esc(a.name)}<small>${esc(c.label.toLowerCase())}</small></span><b>${money(P.addonPrice(a, st.cycle))}</b></div>`; }).join('')}
        ${st.wordpress ? `<div class="sum-row"><span>WordPress install</span><b>Free</b></div>` : ''}
        <div class="sum-total"><span>Total due today</span><b>${money(total(), { approx: true })}</b></div>
        ${P.currency !== 'KES' ? `<p class="fine">Billed as ${P.kes(total())}.</p>` : ''}
        ${server ? `<p class="fine">Then ${money(p.monthly)} a month.</p>` : ''}`;
    }
    function showDomain(status) {
      const d = st.domain; const box = $('#cfgDomainResult'); const x = P.tld(d.tld);
      const msgs = {
        register: {
          checking: `<span class="st st-wait"><i></i> Checking ${esc(d.name)}…</span>`,
          available: `<span class="st st-ok">${icon('check')} ${esc(d.name)} is available</span>${freeSt() === 'free' ? `<span class="r-price"><b>Free</b><small>first year, with this plan</small></span>` : `<span class="r-price"><b>${money(x.register)}</b><small>${freeSt() === 'yearly' ? 'free if you pay yearly' : 'first year'}</small></span>`}`,
          taken: `<span class="st st-no">${icon('cross')} ${esc(d.name)} is taken.</span><button type="button" class="link-btn" data-to="transfer">It's mine: transfer it</button><button type="button" class="link-btn" data-to="own">It's mine: keep it where it is</button>`,
          unknown: `<span class="st st-unk">${icon('info')} We couldn't check ${esc(d.name)} right now. We'll confirm it before we register.</span>`
        },
        transfer: {
          checking: `<span class="st st-wait"><i></i> Checking ${esc(d.name)}…</span>`,
          available: `<span class="st st-no">${icon('cross')} ${esc(d.name)} isn't registered yet.</span><button type="button" class="link-btn" data-to="register">Register it instead</button>`,
          taken: `<span class="st st-ok">${icon('check')} ${esc(d.name)} can be transferred</span><span class="r-price"><b>${money(x.transfer)}</b><small>includes a year on most extensions</small></span>`,
          unknown: `<span class="st st-unk">${icon('info')} We couldn't check ${esc(d.name)}. We'll confirm the transfer with you.</span>`
        }
      };
      box.innerHTML = msgs[st.mode][status];
      if (x && x.docs) box.insertAdjacentHTML('beforeend', `<span class="r-note">${icon('doc')} ${esc(x.note)}</span>`);
      $$('[data-to]', box).forEach((b) => b.addEventListener('click', () => {
        const name = d.name; setMode(b.dataset.to); $('#cfgDomain').value = name; submitDomain();
      }));
    }
    async function submitDomain() {
      $('#cfgError').hidden = true;
      const parsed = P.parseDomain($('#cfgDomain').value);
      const box = $('#cfgDomainResult');
      if (!parsed || !P.validLabel(parsed.sld)) { st.domain = null; box.innerHTML = '<span class="st st-no">Type a domain like <b>mybusiness.co.ke</b>.</span>'; renderSummary(); return; }
      if (!parsed.tld) parsed.tld = st.mode === 'own' ? null : C.suggest[0];
      if (!parsed.tld) { st.domain = null; box.innerHTML = '<span class="st st-no">Add the extension too, like <b>.co.ke</b> or <b>.com</b>.</span>'; renderSummary(); return; }
      if (st.mode !== 'own' && !P.tld(parsed.tld)) { st.domain = null; box.innerHTML = `<span class="st st-no">We don't sell <b>${esc(parsed.tld)}</b> domains yet. You can still host a domain you own: choose "I already own one".</span>`; renderSummary(); return; }
      const name = parsed.sld + parsed.tld;
      $('#cfgDomain').value = name;
      st.domain = { name, sld: parsed.sld, tld: parsed.tld, status: 'checking' };
      if (st.mode === 'own') { st.domain.status = 'own'; box.innerHTML = `<span class="st st-ok">${icon('check')} We'll host ${esc(name)}. Keep it at your registrar and point it to us.</span>`; renderSummary(); return; }
      const mine = st.domain; showDomain('checking'); renderSummary();
      const s = await P.checkDomain(name);
      if (st.domain !== mine) return; // they typed something else meanwhile
      mine.status = s; showDomain(s);
      if ((st.mode === 'register' && s === 'taken') || (st.mode === 'transfer' && s === 'available')) st.domain = Object.assign(mine, { blocked: true });
      renderSummary();
    }

    $$('.seg [data-mode]').forEach((b) => b.addEventListener('click', () => { const v = $('#cfgDomain').value; setMode(b.dataset.mode); if (v.trim()) submitDomain(); }));
    $('#cfgDomainForm').addEventListener('submit', (e) => { e.preventDefault(); submitDomain(); });
    if (!server) $('#cfgWp').addEventListener('change', (e) => { st.wordpress = e.target.checked; renderSummary(); });
    $$('[data-addon]').forEach((cb) => cb.addEventListener('change', () => {
      st.addons = $$('[data-addon]').filter((x) => x.checked).map((x) => x.dataset.addon); renderSummary();
    }));
    $('#cfgContinue').addEventListener('click', () => {
      const err = $('#cfgError');
      const fail = (m) => { err.innerHTML = m; err.hidden = false; $('#cfgDomain').focus(); };
      if (!st.domain) return fail('Choose a domain for this plan first: register a new one, transfer one, or use one you own.');
      if (st.domain.status === 'checking') return fail('Still checking the domain. One moment…');
      if (st.domain.blocked) return fail(st.mode === 'register' ? `${esc(st.domain.name)} is taken. Pick another name, or choose "Transfer my domain" if it's yours.` : `${esc(st.domain.name)} isn't registered yet. Choose "Register a new domain" instead.`);
      const hostId = server
        ? P.addItem({ type: 'server', plan: p.id, domain: { mode: st.mode, name: st.domain.name } })
        : P.addItem({ type: 'hosting', plan: p.id, cycle: st.cycle, domain: { mode: st.mode, name: st.domain.name }, wordpress: st.wordpress, addons: st.addons.slice() });
      const loose = P.cart.items.find((i) => i.type === 'domain' && i.name === st.domain.name && !i.for);
      if (st.mode !== 'own' && loose) P.updateItem(loose.uid, { for: hostId, action: st.mode });
      else if (st.mode !== 'own' && !P.hasDomain(st.domain.name)) P.addItem({ type: 'domain', action: st.mode, name: st.domain.name, tld: st.domain.tld, years: 1, for: hostId });
      go('', false);
    });

    document.addEventListener('pth:currency', onCurrency);
    function onCurrency() { if (!document.body.contains($('#cfgCycles'))) { document.removeEventListener('pth:currency', onCurrency); return; } renderCycles(); renderAddonPrices(); renderSummary(); if (st.domain && st.domain.status && st.domain.status !== 'own') showDomain(st.domain.status); }
    renderCycles(); renderAddonPrices(); setMode('register');
    $('#cfgDomain').focus({ preventScroll: true });
  }

  /* =========================================================
     2. The cart
     ========================================================= */
  function lineDescription(i, fmt = money) {
    if (i.type === 'web') {
      const p = P.webPlan(i.plan);
      return { title: `Website · ${p.name}`, sub: `From ${fmt(p.price)} · ${Math.round(C.web.deposit * 100)}% deposit now, the balance in one or two instalments` };
    }
    if (i.type === 'pos') {
      const p = P.posPlan(i.plan);
      return { title: `Pizza POS · ${p.name}`, sub: `${fmt(p.setup)} one-time setup + first month, then ${fmt(p.monthly)} a month` };
    }
    if (i.type === 'server') {
      const p = P.serverPlan(i.plan);
      const how = { register: 'registering', transfer: 'transferring', own: 'your own domain' }[i.domain.mode];
      return { title: p.title, sub: `${i.domain.name} · ${how} · ${fmt(p.setup)} setup + first month, then ${fmt(p.monthly)} a month` };
    }
    if (i.type === 'hosting') {
      const p = P.plan(i.plan);
      const how = { register: 'registering', transfer: 'transferring', own: 'your own domain' }[i.domain.mode];
      return { title: `Tier ${p.tier} · ${p.name} hosting`, sub: `${i.domain.name} · ${how}${i.wordpress ? ' · WordPress installed for you' : ''}` };
    }
    return { title: i.name, sub: i.action === 'transfer' ? 'Domain transfer · 1 year' : P.domainFreeNow(i) ? 'Domain registration · first year free with your hosting' : 'Domain registration' };
  }
  function cartView() {
    setStep('cart');
    const items = P.cart.items;
    if (!items.length) {
      app.innerHTML = `<div class="empty">
        <span class="empty-ico">${icon('cart')}</span>
        <h1 class="c-title">Your cart is <em>empty</em>.</h1>
        <p class="c-sub">Pick a hosting plan, find a domain, choose a website package or a Pizza POS plan to get started.</p>
        <div class="h-cta-row"><a class="btn btn-primary" href="../#plans"><span>Browse hosting</span>${icon('arrow')}</a><a class="btn btn-ghost" href="../domains/"><span>Find a domain</span></a><a class="btn btn-ghost" href="../../web-design/#packages"><span>Websites</span></a><a class="btn btn-ghost" href="../../pos/#plans"><span>Pizza POS</span></a></div>
      </div>`;
      return;
    }
    const hasHosting = items.some((i) => i.type === 'hosting');
    const lonelyDomains = items.filter((i) => i.type === 'domain' && !i.for);
    app.innerHTML = `
      <div class="cfg">
        <div class="cfg-main">
          <h1 class="c-title">Review your <em>order</em>.</h1>
          <div class="lines">${items.map(lineHTML).join('')}</div>
          ${!hasHosting && lonelyDomains.length ? `<a class="upsell" href="../#plans"><span class="promo-ico">${icon('server')}</span><span><b>Add hosting for ${esc(lonelyDomains[0].name)}</b><small>Website, email and free SSL from ${money(Math.min(...C.plans.map((p) => p.yearly)))} a year.</small></span>${icon('arrow')}</a>` : ''}
          <div class="keep"><a href="../#plans">+ Add hosting</a><a href="../domains/">+ Register a domain</a><a href="../domains/?a=transfer">+ Transfer a domain</a><a href="../reseller/">+ Reseller hosting</a><a href="../vps/">+ VPS</a><a href="../../web-design/#packages">+ Website</a><a href="../../pos/#plans">+ Pizza POS</a><button type="button" class="link-btn danger" id="emptyCart">Empty cart</button></div>
        </div>
        <aside class="summary" aria-label="Order summary">
          <div class="sum-card">
            <h2 class="sum-h">Order summary</h2>
            ${items.map((i) => { const d = lineDescription(i); return `<div class="sum-row"><span>${esc(d.title)}</span><b>${priceOf(i)}</b></div>`; }).join('')}
            <div class="sum-total"><span>Total due today</span><b>${money(P.cartTotal(), { approx: true })}</b></div>
            ${P.currency !== 'KES' ? `<p class="fine">Billed as ${P.kes(P.cartTotal())}.</p>` : ''}
            ${monthlyNote()}${balanceNote()}
            <button class="btn btn-primary btn-block" type="button" id="toCheckout"><span>Checkout</span>${icon('arrow')}</button>
            <label class="cur-inline cur-sum"><span>Currency</span><select class="select select-sm" data-currency-select aria-label="Currency"></select></label>
            <p class="fine">No payment is taken on this site. We send you an invoice after you send your order.</p>
          </div>
        </aside>
      </div>`;
    bindCurrencyHere();
    $('#toCheckout').addEventListener('click', () => go('step=checkout'));
    $('#emptyCart').addEventListener('click', () => { if (confirm('Remove everything from your cart?')) P.clearCart(); });
    app.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => P.removeItem(b.dataset.remove)));
    app.querySelectorAll('[data-cycle-for]').forEach((s) => s.addEventListener('change', () => P.updateItem(s.dataset.cycleFor, { cycle: s.value })));
    app.querySelectorAll('[data-years-for]').forEach((s) => s.addEventListener('change', () => P.updateItem(s.dataset.yearsFor, { years: +s.value })));
    app.querySelectorAll('[data-drop-addon]').forEach((b) => b.addEventListener('click', () => {
      const [uidv, aid] = b.dataset.dropAddon.split('|'); const it = P.cart.items.find((x) => x.uid === uidv);
      if (it) P.updateItem(uidv, { addons: it.addons.filter((a) => a !== aid) });
    }));
  }
  // "Pizza POS and VPS hosting": what the monthly amount after the first order pays for
  function monthlyFor(items) {
    const names = [];
    items.forEach((i) => {
      const n = i.type === 'pos' ? 'Pizza POS' : i.type === 'server' ? (P.serverPlan(i.plan).family === 'vps' ? 'VPS hosting' : 'reseller hosting') : null;
      if (n && !names.includes(n)) names.push(n);
    });
    return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
  }
  function monthlyNote(fmt = money) {
    const m = P.cartMonthly();
    return m ? `<p class="fine">Then ${fmt(m)} a month for ${esc(monthlyFor(P.cart.items))}.</p>` : '';
  }
  function balanceNote(fmt = money) {
    const b = P.cartBalance();
    return b ? `<p class="fine">Then ${fmt(b)} balance for your website, in one or two instalments as we agree.</p>` : '';
  }
  // "Free" for a domain whose only year is included with the hosting
  const priceOf = (i, fmt = money) => (i.type === 'domain' && P.domainFreeNow(i) && !P.itemPrice(i) ? 'Free' : fmt(P.itemPrice(i)));
  function lineHTML(i) {
    const d = lineDescription(i);
    let controls = '';
    let extra = '';
    if (i.type === 'web') {
      const p = P.webPlan(i.plan); const dep = P.webDeposit(p);
      extra = `<p class="fine">Due today: a ${Math.round(C.web.deposit * 100)}% deposit of ${money(dep)}. The balance of ${money(p.price - dep)} is paid in one or two instalments, as we agree. Customisations can raise the price; we confirm it with you before work starts.</p>`;
    } else if (i.type === 'server') {
      const p = P.serverPlan(i.plan);
      extra = `<p class="fine">Due today: ${money(p.setup)} setup and ${money(p.monthly)} for the first month. After that, ${money(p.monthly)} a month.</p>`;
    } else if (i.type === 'pos') {
      const p = P.posPlan(i.plan);
      extra = `<p class="fine">Due today: ${money(p.setup)} setup and ${money(p.monthly)} for the first month. After that, ${money(p.monthly)} a month. We set it up and train your team.</p>`;
    } else if (i.type === 'hosting') {
      controls = `<label class="mini"><span>Billing</span><select class="select select-sm" data-cycle-for="${i.uid}">${C.cycles.map((c) => `<option value="${c.id}"${c.id === i.cycle ? ' selected' : ''}>${esc(c.label)} · ${money(P.planPrice(P.plan(i.plan), c.id))}</option>`).join('')}</select></label>`;
      if (i.addons && i.addons.length) extra = `<ul class="line-addons">${i.addons.map((id) => { const a = P.addon(id); return a ? `<li>${icon('check')} ${esc(a.name)} <span>${money(P.addonPrice(a, i.cycle))}</span><button type="button" class="link-btn" data-drop-addon="${i.uid}|${id}" aria-label="Remove ${esc(a.name)}">Remove</button></li>` : ''; }).join('')}</ul>`;
    } else if (i.action === 'register') {
      const x = P.tld(i.tld);
      const fs = P.domainStatus(i); const off = fs === 'free' ? x.register : 0;
      controls = `<label class="mini"><span>Period</span><select class="select select-sm" data-years-for="${i.uid}">${[1, 2, 3, 5].map((y) => { const v = P.domainPrice(x, 'register', y) - off; return `<option value="${y}"${y === (i.years || 1) ? ' selected' : ''}>${y} ${y === 1 ? 'year' : 'years'} · ${v ? money(v) : 'Free'}</option>`; }).join('')}</select></label>`;
      if (fs === 'free') extra = `<p class="fine free-note">${icon('star')} First year free with your hosting. Renews at ${money(x.renew)} a year.</p>`;
      if (fs === 'yearly') extra = `<p class="fine free-note">${icon('star')} Free for the first year if you pay for your hosting yearly or longer.</p>`;
      if (x && x.docs) extra += `<p class="r-note">${icon('doc')} ${esc(x.note)}</p>`;
    } else {
      extra = '<p class="fine">We ask for the transfer code privately after you order. Unlock the domain at your current registrar first.</p>';
    }
    const linked = i.for ? '<span class="tag">with your hosting</span>' : '';
    return `<article class="line">
      <span class="line-ico">${icon({ pos: 'pos', web: 'layout', hosting: 'server', server: 'server' }[i.type] || (i.action === 'transfer' ? 'transfer' : 'globe'))}</span>
      <div class="line-body"><h3>${esc(d.title)} ${linked}</h3><p>${esc(d.sub)}</p>${extra}<div class="line-ctl">${controls}</div></div>
      <div class="line-end"><b>${priceOf(i)}</b><button type="button" class="icon-btn" data-remove="${i.uid}" aria-label="Remove ${esc(d.title)}">${icon('trash')}</button></div>
    </article>`;
  }

  /* =========================================================
     3. Checkout
     ========================================================= */
  function checkout() {
    if (!P.cart.items.length) { go('', false); return; }
    setStep('checkout');
    const draft = P.store.get(DRAFT_KEY, {});
    const v = (k, d = '') => esc(draft[k] != null ? draft[k] : d);
    app.innerHTML = `
      <form class="cfg" id="coForm" novalidate>
        <div class="cfg-main">
          <a class="back" href="./">${icon('arrow', 'flip')} Back to cart</a>
          <h1 class="c-title">Your <em>details</em>.</h1>
          <p class="c-sub">We use these for your invoice, your hosting account and the domain's registrant record.</p>
          <section class="c-box">
            <h2 class="c-h"><span>1</span> Contact</h2>
            <div class="fields">
              <label class="f"><span>First name</span><input name="first" required autocomplete="given-name" value="${v('first')}"></label>
              <label class="f"><span>Last name</span><input name="last" required autocomplete="family-name" value="${v('last')}"></label>
              <label class="f"><span>Email</span><input name="email" type="email" required autocomplete="email" value="${v('email')}"></label>
              <label class="f"><span>Phone (WhatsApp)</span><input name="phone" type="tel" required autocomplete="tel" placeholder="07xx xxx xxx" value="${v('phone')}"></label>
              <label class="f f-wide"><span>Company or organisation <small>optional</small></span><input name="company" autocomplete="organization" value="${v('company')}"></label>
              <label class="f"><span>Town or city</span><input name="city" required autocomplete="address-level2" value="${v('city')}"></label>
              <label class="f"><span>Country</span><input name="country" required autocomplete="country-name" value="${v('country', 'Kenya')}"></label>
            </div>
          </section>
          <section class="c-box">
            <h2 class="c-h"><span>2</span> How you'll pay</h2>
            <div class="pay">
              ${[['M-Pesa', 'We send a till or paybill number with your invoice.'], ['Bank transfer', 'We send our bank details with your invoice.'], ['Card', 'We send a secure card payment link.']].map(([m, t], i) => `<label class="pay-opt"><input type="radio" name="pay" value="${m}" ${(draft.pay ? draft.pay === m : i === 0) ? 'checked' : ''}><span><b>${m}</b><small>${t}</small></span></label>`).join('')}
            </div>
          </section>
          <section class="c-box">
            <h2 class="c-h"><span>3</span> Anything else?</h2>
            <label class="f f-wide"><span>Order notes <small>optional</small></span><textarea name="notes" rows="3" placeholder="e.g. Please move my website from my old host">${v('notes')}</textarea></label>
            <label class="opt opt-terms"><input type="checkbox" name="terms" required><span class="opt-box"></span><span class="opt-text"><b>I agree to the order terms</b><small>${termsText()}</small></span></label>
          </section>
        </div>
        <aside class="summary" aria-label="Order summary">
          <div class="sum-card">
            <h2 class="sum-h">Order summary</h2>
            ${P.cart.items.map((i) => { const d = lineDescription(i); return `<div class="sum-row"><span>${esc(d.title)}<small>${esc(d.sub)}</small></span><b>${priceOf(i)}</b></div>`; }).join('')}
            <div class="sum-total"><span>Total due today</span><b>${P.kes(P.cartTotal())}</b></div>
            ${monthlyNote(P.kes)}${balanceNote(P.kes)}
            <p class="cfg-error" id="coError" role="alert" hidden></p>
            <button class="btn btn-primary btn-block" type="submit" data-send="whatsapp"><span>Place order on WhatsApp</span>${icon('whatsapp')}</button>
            <button class="btn btn-ghost btn-block" type="submit" data-send="email"><span>Place order by email</span>${icon('mail')}</button>
            <p class="fine">Your order opens in WhatsApp or your email app, ready to send. Nothing is paid on this site.</p>
          </div>
        </aside>
      </form>`;
    const form = $('#coForm');
    let sendBy = 'whatsapp';
    $$('[data-send]', form).forEach((b) => b.addEventListener('click', () => { sendBy = b.dataset.send; }));
    form.addEventListener('input', () => { P.store.set(DRAFT_KEY, readForm(form)); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = $('#coError'); err.hidden = true;
      $$('.f.bad, .opt.bad', form).forEach((f) => f.classList.remove('bad'));
      const bad = $$('input[required], textarea[required]', form).filter((el) => !el.checkValidity() || (el.type !== 'checkbox' && !el.value.trim()));
      const phone = form.elements.phone.value.replace(/[^\d+]/g, '');
      if (phone && phone.replace(/\D/g, '').length < 9) bad.push(form.elements.phone);
      if (bad.length) {
        bad.forEach((el) => { const f = el.closest('.f, .opt'); if (f) f.classList.add('bad'); });
        err.textContent = bad.some((el) => el.name === 'terms') && bad.length === 1 ? 'Please agree to the order terms.' : 'Please fill in the highlighted details.';
        err.hidden = false; bad[0].focus(); return;
      }
      const customer = readForm(form);
      const order = makeOrder(customer, sendBy);
      P.store.set(ORDER_KEY, order);
      P.store.set(DRAFT_KEY, {});
      // open the message now, while the click still counts as the person's own action
      const link = sendBy === 'email' ? P.mail(`Hosting order ${order.id}`, orderText(order)) : P.wa(orderText(order));
      if (sendBy === 'email') location.href = link; else window.open(link, '_blank', 'noopener');
      P.clearCart();
      go('step=done&order=' + encodeURIComponent(order.id));
    });
  }
  function termsText() {
    const kinds = new Set(P.cart.items.map((i) => i.type));
    const t = [];
    if (kinds.has('hosting')) t.push('Hosting can be refunded within 30 days.');
    if (kinds.has('hosting') || kinds.has('domain')) t.push("Domain registrations, transfers and paid SSL certificates can't be refunded once processed.");
    if (kinds.has('pos')) t.push("Pizza POS setup fees can't be refunded once setup has started. The POS is billed monthly and you can stop it before any new month.");
    if (kinds.has('web')) t.push(`Website prices are starting prices: customisations can raise them, and we confirm the final price before work starts. The ${Math.round(C.web.deposit * 100)}% deposit can't be refunded once design has started, and the balance is paid in one or two instalments, as agreed.`);
    if (kinds.has('server')) t.push("Reseller and VPS hosting are billed monthly. Their setup fees can't be refunded once the account or server is set up.");
    t.push('Services renew at the end of each period unless cancelled.');
    return t.join(' ');
  }
  function readForm(form) {
    const f = form.elements;
    return { first: f.first.value.trim(), last: f.last.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), company: f.company.value.trim(), city: f.city.value.trim(), country: f.country.value.trim(), pay: (form.querySelector('input[name="pay"]:checked') || {}).value || 'M-Pesa', notes: f.notes.value.trim() };
  }
  function makeOrder(customer, sentBy) {
    const d = new Date();
    const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const rand = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
    const lines = P.cart.items.map((i) => {
      const desc = lineDescription(i, P.kes);
      const out = { title: desc.title, sub: desc.sub, price: P.itemPrice(i), type: i.type };
      if (i.type === 'web') {
        const p = P.webPlan(i.plan);
        out.name = p.name; out.full = p.price; out.balance = p.price - P.webDeposit(p);
      } else if (i.type === 'pos') {
        const p = P.posPlan(i.plan);
        out.name = p.name; out.setup = p.setup; out.monthly = p.monthly;
      } else if (i.type === 'server') {
        const p = P.serverPlan(i.plan);
        out.name = p.title; out.family = p.family; out.setup = p.setup; out.monthly = p.monthly; out.domain = i.domain;
      } else if (i.type === 'hosting') {
        out.cycle = P.cycle(i.cycle).label;
        out.addons = (i.addons || []).map((id) => ({ name: P.addon(id).name, price: P.addonPrice(P.addon(id), i.cycle) }));
        out.base = P.planPrice(P.plan(i.plan), i.cycle);
        out.domain = i.domain; out.wordpress = !!i.wordpress;
      } else { out.years = i.action === 'transfer' ? 1 : (i.years || 1); out.action = i.action; out.name = i.name; out.free = P.domainFreeNow(i); }
      return out;
    });
    return { id: `PTH-${stamp}-${rand}`, date: d.toISOString(), lines, total: P.cartTotal(), monthly: P.cartMonthly(), monthlyFor: monthlyFor(P.cart.items), balance: P.cartBalance(), customer, sentBy };
  }
  function orderText(o) {
    const c = o.customer;
    // "order for hosting, a website and Pizza POS"
    const parts = [];
    if (o.lines.some((l) => ['hosting', 'domain', 'server'].includes(l.type))) parts.push('hosting');
    if (o.lines.some((l) => l.type === 'web')) parts.push('a website');
    if (o.lines.some((l) => l.type === 'pos')) parts.push('Pizza POS');
    const what = parts.length > 1 ? `order for ${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : { hosting: 'hosting order', 'a website': 'website order', 'Pizza POS': 'Pizza POS order' }[parts[0]];
    const L = [`Hello Pizza Technologies, I'd like to place this ${what}.`, '', `Order ${o.id}`];
    o.lines.forEach((l) => {
      if (l.type === 'web') {
        L.push(`• Website, ${l.name}: from ${P.kes(l.full)}`);
        L.push(`   ${Math.round(C.web.deposit * 100)}% deposit now: ${P.kes(l.price)}`);
        L.push(`   Balance ${P.kes(l.balance)} in one or two instalments`);
      } else if (l.type === 'server') {
        L.push(`• ${l.name}: ${P.kes(l.setup)} setup + ${P.kes(l.monthly)} first month = ${P.kes(l.price)}`);
        L.push(`   Domain: ${l.domain.name} (${{ register: 'register new', transfer: 'transfer in', own: 'I own it' }[l.domain.mode]})`);
        L.push(`   Then ${P.kes(l.monthly)} a month`);
      } else if (l.type === 'pos') {
        L.push(`• Pizza POS, ${l.name}: ${P.kes(l.setup)} setup + ${P.kes(l.monthly)} first month = ${P.kes(l.price)}`);
        L.push(`   Then ${P.kes(l.monthly)} a month`);
      } else if (l.type === 'hosting') {
        L.push(`• ${l.title}, ${l.cycle.toLowerCase()}: ${P.kes(l.base)}`);
        L.push(`   Domain: ${l.domain.name} (${{ register: 'register new', transfer: 'transfer in', own: 'I own it' }[l.domain.mode]})`);
        if (l.wordpress) L.push('   Install WordPress: yes');
        l.addons.forEach((a) => L.push(`   + ${a.name}: ${P.kes(a.price)}`));
      } else {
        const cost = l.free ? (l.price ? `${P.kes(l.price)} (first year free with hosting)` : 'Free with hosting') : P.kes(l.price);
        L.push(`• ${l.action === 'transfer' ? 'Domain transfer' : 'Domain registration'}: ${l.name}, ${l.years} ${l.years === 1 ? 'year' : 'years'}: ${cost}`);
      }
    });
    L.push(`Total due now: ${P.kes(o.total)}`);
    if (o.monthly) L.push(`Then ${P.kes(o.monthly)} a month for ${o.monthlyFor || 'Pizza POS'}`);
    if (o.balance) L.push(`Then ${P.kes(o.balance)} balance for the website, in one or two instalments`);
    L.push('', `Name: ${c.first} ${c.last}`, `Email: ${c.email}`, `Phone: ${c.phone}`);
    if (c.company) L.push(`Company: ${c.company}`);
    L.push(`Location: ${c.city}, ${c.country}`, `Pay by: ${c.pay}`);
    if (c.notes) L.push(`Notes: ${c.notes}`);
    return L.join('\n');
  }

  /* =========================================================
     4. Done: send the order
     ========================================================= */
  function done() {
    setStep('done');
    const o = P.store.get(ORDER_KEY, null);
    const want = qs().get('order');
    if (!o || (want && o.id !== want)) {
      app.innerHTML = `<div class="empty"><span class="empty-ico">${icon('info')}</span><h1 class="c-title">We can't find that <em>order</em>.</h1><p class="c-sub">It may have been placed in another browser. Message us and we'll help.</p><div class="h-cta-row"><a class="btn btn-primary" href="${P.wa('Hello Pizza Technologies, I need help with a hosting order' + (want ? ' (' + want + ')' : '') + '.')}" target="_blank" rel="noopener"><span>WhatsApp us</span>${icon('whatsapp')}</a><a class="btn btn-ghost" href="../#plans"><span>Back to hosting</span></a></div></div>`;
      return;
    }
    const text = orderText(o);
    app.innerHTML = `
      <div class="done">
        <div class="done-card">
          <span class="done-ico">${icon('check')}</span>
          <p class="eyebrow"><i></i> Order ${esc(o.id)}</p>
          <h1 class="c-title">Almost there, <em>${esc(o.customer.first)}</em>.</h1>
          <p class="c-sub">Your order is ready. <b>Send it to us to confirm</b>: if WhatsApp didn't open, use the buttons below. We reply with your invoice, then set everything up as soon as it's paid.</p>
          <div class="h-cta-row">
            <a class="btn btn-primary" href="${P.wa(text)}" target="_blank" rel="noopener"><span>Send on WhatsApp</span>${icon('whatsapp')}</a>
            <a class="btn btn-ghost" href="${P.mail('Pizza Technologies order ' + o.id, text)}"><span>Send by email</span>${icon('mail')}</a>
            <button class="btn btn-ghost" type="button" id="copyOrder"><span>Copy order</span></button>
          </div>
          <ol class="next">
            <li><b>Send</b> your order on WhatsApp or by email.</li>
            <li><b>Pay</b> the invoice we send you by ${esc(o.customer.pay)}.</li>
            ${o.lines.some((l) => l.type === 'hosting' || l.type === 'domain') ? `<li><b>Go live:</b> we email your cPanel login and nameservers${o.lines.some((l) => l.type === 'domain') ? ' and register your domain' : ''}.</li>` : ''}
            ${o.lines.some((l) => l.family === 'reseller') ? '<li><b>Start reselling:</b> we email your reseller login so you can create cPanel accounts for your clients.</li>' : ''}
            ${o.lines.some((l) => l.family === 'vps') ? '<li><b>Get your server:</b> we set it up within 4 to 8 hours and email your root and WHM login.</li>' : ''}
            ${o.lines.some((l) => l.type === 'web') ? '<li><b>Plan your website:</b> we call you to agree what it needs and confirm the final price, then start once the deposit is paid.</li>' : ''}
            ${o.lines.some((l) => l.type === 'pos') ? '<li><b>Set up your POS:</b> we load your products or menu, create staff logins and train your team.</li>' : ''}
          </ol>
        </div>
        <aside class="summary">
          <div class="sum-card">
            <h2 class="sum-h">What you ordered</h2>
            ${o.lines.map((l) => `<div class="sum-row"><span>${esc(l.title)}<small>${esc(l.sub)}</small></span><b>${l.free && !l.price ? 'Free' : P.kes(l.price)}</b></div>`).join('')}
            <div class="sum-total"><span>Total due now</span><b>${P.kes(o.total)}</b></div>
            ${o.monthly ? `<p class="fine">Then ${P.kes(o.monthly)} a month for ${esc(o.monthlyFor || 'Pizza POS')}.</p>` : ''}
            ${o.balance ? `<p class="fine">Then ${P.kes(o.balance)} balance for your website, in one or two instalments.</p>` : ''}
            ${(() => { const back = o.lines.every((l) => l.type === 'pos') ? ['../../pos/', 'Back to Pizza POS'] : o.lines.every((l) => l.type === 'web') ? ['../../web-design/', 'Back to websites'] : ['../#plans', 'Back to hosting']; return `<a class="btn btn-ghost btn-block" href="${back[0]}"><span>${back[1]}</span></a>`; })()}
          </div>
        </aside>
      </div>`;
    $('#copyOrder').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(text); b.querySelector('span').textContent = 'Copied'; }
      catch (err) { b.querySelector('span').textContent = 'Copy failed'; }
    });
  }

  function bindCurrencyHere() {
    $$('[data-currency-select]', app).forEach((s) => {
      s.innerHTML = C.currencies.map((c) => `<option value="${c.code}">${c.code}</option>`).join('');
      s.value = P.currency;
      s.addEventListener('change', () => P.setCurrency(s.value));
    });
  }

  /* ---------- router ---------- */
  function route() {
    const q = qs();
    if (q.get('a') === 'add' && q.get('pid')) return configure(q.get('pid'));
    if (q.get('a') === 'add' && q.get('pos')) {
      // cart/?a=add&pos=pos-starter puts that Pizza POS plan in the cart, once
      const id = q.get('pos');
      if (P.posPlan(id) && !P.cart.items.some((i) => i.type === 'pos' && i.plan === id)) P.addItem({ type: 'pos', plan: id });
      return go('', false);
    }
    if (q.get('a') === 'add' && q.get('web')) {
      // cart/?a=add&web=web-startup puts that website package in the cart, once
      const id = q.get('web');
      if (P.webPlan(id) && !P.cart.items.some((i) => i.type === 'web' && i.plan === id)) P.addItem({ type: 'web', plan: id });
      return go('', false);
    }
    if (q.get('step') === 'checkout') return checkout();
    if (q.get('step') === 'done') return done();
    return cartView();
  }
  document.addEventListener('pth:cart', () => { const q = qs(); if (!q.get('a') && !q.get('step')) cartView(); });
  document.addEventListener('pth:currency', () => { const q = qs(); if (q.get('a')) return; if (q.get('step') === 'checkout') return; route(); });
  route();
})();
