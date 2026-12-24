// Free trial and paid access. The real lock is in supabase/schema.sql (videos can only be read with access);
// this file shows the trial banner, the payment screen and the membership page.
(function () {
  const { esc } = window.AV;
  const BKASH = '01919716394', PRICE = 39, DAYS = 30;
  const state = { store: null, info: null, timer: null, poll: null };

  const active = i => !!i && i.status !== 'expired';
  const msLeft = i => (i && i.until ? Date.parse(i.until) - Date.now() : Infinity);
  const daysLeft = i => Math.max(0, Math.ceil(msLeft(i) / 864e5));
  const when = iso => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const left = i => { const d = daysLeft(i); if (msLeft(i) < 36e5) return 'less than an hour'; return msLeft(i) < 864e5 ? Math.max(1, Math.ceil(msLeft(i) / 36e5)) + ' hours' : d + (d === 1 ? ' day' : ' days'); };

  async function refresh() {
    state.info = await state.store.access();
    schedule();
    return state.info;
  }

  // Reload the page when access runs out, so the payment screen appears by itself.
  function schedule() {
    clearTimeout(state.timer);
    const i = state.info;
    if (!i || !i.until || i.status === 'admin' || i.status === 'unlimited') return;
    const ms = msLeft(i);
    if (ms > 0 && ms < 2 ** 31 - 1) state.timer = setTimeout(() => location.reload(), ms + 1500);
  }

  const copyBtn = () => `<button type="button" class="pay-copy" data-copy="${BKASH}" aria-label="Copy bKash number">Copy</button>`;

  function payHtml(info) {
    if (info.pending_trx) {
      return `<div class="pay-wait"><span class="pay-dot" aria-hidden="true"></span><div><b>Waiting for the admin to check your payment</b>
        <p>Transaction ID <code>${esc(info.pending_trx)}</code> was received. Your account unlocks as soon as it is confirmed. This page updates by itself.</p></div></div>
        <button type="button" class="g-submit pay-check">Check again</button>`;
    }
    return `<ol class="pay-steps">
        <li>Open <b>bKash</b> and choose <b>Send Money</b>.</li>
        <li>Send <b>৳${PRICE}</b> to <span class="pay-num">${BKASH}</span> ${copyBtn()}</li>
        <li>In the reference box write <b>Anatomy Album service</b>.</li>
        <li>Paste the <b>Transaction ID (TrxID)</b> from your bKash message below.</li>
      </ol>
      <p class="pay-note">This payment is for the Anatomy Album website service: ${DAYS} days of full access to every video and the 3D body.</p>
      ${info.rejected_note ? `<p class="g-msg" data-bad="1" role="alert">Last payment was not accepted: ${esc(info.rejected_note)}</p>` : ''}
      <form class="g-form pay-form" novalidate>
        <label class="g-f"><span>Transaction ID (TrxID)</span><input name="trx" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="Example: 9A1B2C3D4E" required></label>
        <label class="g-f"><span>The bKash number you paid from (optional)</span><input name="sender" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="01XXXXXXXXX"></label>
        <p class="g-msg pay-msg" role="status" aria-live="polite"></p>
        <button class="g-submit" type="submit">Send Transaction ID</button>
      </form>`;
  }

  // Draws the payment box into `box` and wires it up. `changed(info)` runs after each new status.
  function payBox(box, info, changed) {
    box.innerHTML = payHtml(info);
    const msg = box.querySelector('.pay-msg') || { set textContent(v) {} };
    box.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; setTimeout(() => (b.textContent = 'Copy'), 1600); }
      catch { b.textContent = BKASH; }
    });
    const chk = box.querySelector('.pay-check');
    if (chk) chk.onclick = async () => {
      chk.disabled = true; chk.classList.add('busy');
      try { changed(await refresh()); } catch (e) { /* keep waiting */ }
      chk.disabled = false; chk.classList.remove('busy');
    };
    const f = box.querySelector('form');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const trx = f.elements.trx.value.replace(/\s/g, '').toUpperCase();
      const m = f.querySelector('.pay-msg'), btn = f.querySelector('.g-submit');
      if (!trx) { m.textContent = 'Paste the Transaction ID first.'; m.dataset.bad = '1'; return; }
      btn.disabled = true; btn.classList.add('busy'); m.textContent = ''; m.dataset.bad = '';
      try { await state.store.submitPayment(trx, f.elements.sender.value.trim()); changed(await refresh()); }
      catch (err) { m.textContent = err.message || 'Could not send. Try again.'; m.dataset.bad = '1'; btn.disabled = false; btn.classList.remove('busy'); }
    };
  }

  function gate(store) {
    state.store = store;
    return refresh().then(info => {
      if (!info || active(info)) return;
      return new Promise(resolve => {
        const g = document.createElement('div');
        g.className = 'gate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true');
        g.innerHTML = `<div class="gate-bg" aria-hidden="true"><i></i><i></i><i></i></div><div class="gate-wrap">
          <div class="gate-brand"><span class="mark" aria-hidden="true"></span><b>Anatomy <em>Album</em></b></div>
          <div class="gate-hero"><h1>Your free trial has ended</h1><p>Unlock every video and the 3D body for ${DAYS} days. It costs only ৳${PRICE}.</p></div>
          <div class="gate-card"><div class="pay-box"></div></div>
          <button type="button" class="g-link" data-out>Sign out</button></div>`;
        document.body.appendChild(g); document.body.classList.add('gated');
        const box = g.querySelector('.pay-box');
        const done = i => {
          if (!active(i)) return payBox(box, i, done);
          clearInterval(state.poll);
          g.classList.add('out');
          setTimeout(() => { g.remove(); document.body.classList.remove('gated'); resolve(); }, 280);
        };
        payBox(box, info, done);
        g.querySelector('[data-out]').onclick = async () => { try { await store.signOut(); } finally { location.hash = '#/'; location.reload(); } };
        // While a payment is waiting, look again every 20 seconds.
        state.poll = setInterval(async () => { if (state.info && state.info.pending_trx) { try { const i = await refresh(); if (active(i) || !i.pending_trx) done(i); } catch (e) { /* try later */ } } }, 20000);
      });
    }).catch(e => { console.warn('Access check skipped:', e.message); }); // SQL not installed yet: never lock people out
  }

  function chipHtml() {
    const i = state.info;
    setTimeout(paintStrip, 0);
    // On phones the chip is hidden; the menu button gets a green dot instead (see styles.css).
    document.documentElement.dataset.mem = '';
    document.documentElement.style.removeProperty('--mem-t');
    if (!i || (i.status !== 'trial' && i.status !== 'paid')) return '';
    if (i.status === 'paid' && msLeft(i) > 3 * 864e5) return '';
    document.documentElement.dataset.mem = i.status === 'trial' ? 'trial' : 'warn';
    const sh = left(i).replace(/^less than an hour$/, '<1h').replace(/ days?$/, 'd').replace(/ hours$/, 'h');
    document.documentElement.style.setProperty('--mem-t', JSON.stringify(sh + ' left'));
    document.documentElement.style.setProperty('--mem-s', JSON.stringify(sh));
    document.documentElement.style.setProperty('--mem-m', JSON.stringify(left(i).replace(/^less than an hour$/, '<1 hour')));
    const trial = i.status === 'trial';
    const pre = trial ? 'Free trial:\u00a0' : 'Access ends in\u00a0', rest = trial ? `${left(i)} left` : left(i);
    return `<a class="trial-chip${trial ? '' : ' warn'}" href="#/membership" title="${esc((pre + rest).replace(/\u00a0/g, ' ') + '. Open Membership to unlock or renew.')}"><span class="tc-l">${esc(pre)}</span><span class="tc-d">${esc(rest)}</span><b class="tc-b">${trial ? 'Unlock' : 'Renew'}</b></a>`;
  }

  // Phones: the header has no room for the chip, so the same message sits in a slim strip under it.
  function paintStrip() {
    const el = document.getElementById('trial-strip');
    if (!el) return;
    const i = state.info;
    const on = i && (i.status === 'trial' || (i.status === 'paid' && msLeft(i) <= 3 * 864e5));
    el.hidden = !on;
    if (!on) { el.innerHTML = ''; return; }
    const trial = i.status === 'trial';
    el.className = 'trial-strip' + (trial ? '' : ' warn');
    el.innerHTML = `<a href="#/membership"><span>${trial ? 'Free trial:' : 'Access ends in'}\u00a0${esc(trial ? left(i) + ' left' : left(i))}</span><b>${trial ? 'Unlock' : 'Renew'}</b></a>`;
  }

  // A link in the menu drawer (phones and tablets), where the header has no room for the chip.
  function navHtml(n) {
    const i = state.info;
    if (!i || i.status === 'admin' || i.status === 'unlimited' || i.status === 'free') return '';
    const sub = i.status === 'trial' ? `Free trial: ${left(i)} left` : i.status === 'paid' ? `Active, ${left(i)} left` : 'Unlock full access';
    return `<a href="#/membership" style="--n:${n}" class="nav-mem"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg></i><span class="t"><b>Membership</b><small>${esc(sub)}</small></span></a>`;
  }

  // A calm banner on the home page while the free trial runs (or when paid access is about to end).
  function bannerHtml() {
    const i = state.info;
    if (!i || (i.status !== 'trial' && !(i.status === 'paid' && msLeft(i) <= 3 * 864e5))) return '';
    const trial = i.status === 'trial';
    return `<section class="unlock-banner${trial ? '' : ' warn'}" aria-label="Membership">
      <div class="ub-text"><h2>${trial ? `Your free trial ends in ${esc(left(i))}` : `Your access ends in ${esc(left(i))}`}</h2>
        <p>${trial ? 'After that every video, the 3D body and the full VisceraX guide need membership.' : 'Renew to keep every video, the 3D body and the full VisceraX guide.'} It costs <b>৳${PRICE}</b> for ${DAYS} days.</p>
        <ol class="ub-steps"><li>Send ৳${PRICE} with bKash</li><li>Paste the Transaction ID</li><li>The admin unlocks it</li></ol></div>
      <a class="btn ub-btn" href="#/membership">${trial ? 'Unlock full access' : 'Renew access'}</a></section>`;
  }

  async function page(root) {
    let i = state.info;
    try { i = await refresh(); } catch (e) { /* show what we have */ }
    if (!i) { root.innerHTML = '<div class="box"><h1>Membership</h1><p>Could not load your membership. Try again later.</p></div>'; return; }
    const full = i.status === 'admin' || i.status === 'unlimited' || i.status === 'free';
    const head = { free: ['Everything is free', 'Every video, the 3D body and the full VisceraX guide are open to everyone right now.'], admin: ['Admin access', 'Admins have full access.'], unlimited: ['Unlimited access', 'Your access never ends.'],
      trial: ['Unlock full access', `Your free trial ends on ${i.until ? when(i.until) : ''} (${left(i)} left).`], paid: ['Your membership', `Active until ${i.until ? when(i.until) : ''} (${left(i)} left). You can add more days any time.`] }[i.status] || ['Unlock full access', 'Your free trial has ended.'];
    root.innerHTML = `<div class="box member-page"><h1>${head[0]}</h1><p class="hint">${head[1]}</p>
      ${full ? '' : `<div class="mem-price"><div><b><u>৳</u>${PRICE}</b><span>for ${DAYS} days</span></div>
        <ul><li>Every video, always in full</li><li>The interactive 3D body</li><li>The full VisceraX guide with PDF</li></ul></div>
        <ol class="mem-flow" aria-label="How it works"><li><b>Send ৳${PRICE}</b><span>with bKash Send Money</span></li><li><b>Paste the TrxID</b><span>from your bKash message</span></li><li><b>Get unlocked</b><span>the admin checks it</span></li></ol>
        <div class="pay-box"></div>`}</div>`;
    const box = root.querySelector('.pay-box');
    if (box) { const redraw = n => { payBox(box, n, redraw); const c = document.querySelector('.trial-chip'); if (c) c.outerHTML = chipHtml() || ''; }; payBox(box, i, redraw); }
  }

  // Free trial members read the demo of each manual; paid, unlimited and admin accounts read the full one.
  const isTrial = () => !!state.info && state.info.status === 'trial';
  // Back/forward must never land on the Membership page during the trial (only on the last day).
  // Only a real click on a membership link (or the /membership/ short link) opens it.
  let intent = false;
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href="#/membership"]'); if (a) intent = true; }, true);
  const allowMembership = () => {
    if (intent) { intent = false; return true; }
    const i = state.info;
    return !(i && i.status === 'trial' && msLeft(i) > 864e5);
  };
  const wantMembership = () => { intent = true; };
  window.AV.access = { allowMembership, wantMembership, gate, chipHtml, navHtml, bannerHtml, page, state, isTrial };
})();
