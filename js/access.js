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
    if (!i || (i.status !== 'trial' && i.status !== 'paid')) return '';
    if (i.status === 'paid' && msLeft(i) > 3 * 864e5) return '';
    const pre = i.status === 'trial' ? 'Free trial:\u00a0' : 'Access ends in\u00a0', rest = i.status === 'trial' ? `${left(i)} left` : left(i);
    return `<a class="trial-chip${i.status === 'paid' ? ' warn' : ''}" href="#/membership" title="${esc((pre + rest).replace(/\u00a0/g, " "))}"><span class="tc-l">${esc(pre)}</span>${esc(rest)}</a>`;
  }

  async function page(root) {
    let i = state.info;
    try { i = await refresh(); } catch (e) { /* show what we have */ }
    if (!i) { root.innerHTML = '<div class="box"><h1>Membership</h1><p>Could not load your membership. Try again later.</p></div>'; return; }
    const head = { admin: ['Admin access', 'Admins have full access.'], unlimited: ['Unlimited access', 'Your access never ends.'],
      trial: ['Free trial', `Ends on ${i.until ? when(i.until) : ''} (${left(i)} left).`], paid: ['Full access', `Active until ${i.until ? when(i.until) : ''} (${left(i)} left).`] }[i.status] || ['Membership', ''];
    root.innerHTML = `<div class="box member-page"><h1>${head[0]}</h1><p class="hint">${head[1]}</p>
      ${i.status === 'admin' || i.status === 'unlimited' ? '' : `<h2>Add ${DAYS} days for ৳${PRICE}</h2><div class="pay-box"></div>`}</div>`;
    const box = root.querySelector('.pay-box');
    if (box) { const redraw = n => { payBox(box, n, redraw); const c = document.querySelector('.trial-chip'); if (c) c.outerHTML = chipHtml() || ''; }; payBox(box, i, redraw); }
  }

  // Free trial members read the demo of each manual; paid, unlimited and admin accounts read the full one.
  const isTrial = () => !!state.info && state.info.status === 'trial';
  window.AV.access = { gate, chipHtml, page, state, isTrial };
})();
