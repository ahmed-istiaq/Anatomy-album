// Messages: admin -> member, and member feedback -> admin. One shared thread view.
(function () {
  const { esc, toast } = window.AV;
  const store = () => window.AV.store;
  const when = iso => { const d = new Date(iso); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
  const body = t => esc(t).replace(/\n/g, '<br>');
  let counts = { mine: 0, inbox: 0 };

  // Red dot on the account button + number in the menu and the admin side bar.
  function paint() {
    const n = counts.mine + counts.inbox;
    document.querySelectorAll('[data-account]').forEach(b => { b.classList.toggle('has-unread', n > 0); });
    const l = document.querySelector('.acct-menu [data-msgs] b'); if (l) { l.textContent = counts.mine || ''; l.hidden = !counts.mine; }
    const a = document.querySelector('.side-nav [data-badge="messages"]'); if (a) { a.textContent = counts.inbox; a.hidden = !counts.inbox; }
  }
  async function refresh() {
    try { if (window.AV.auth && window.AV.auth.state && window.AV.auth.state.user) counts = await store().unread(); else counts = { mine: 0, inbox: 0 }; } catch (_) { /* offline */ }
    paint(); return counts;
  }
  setInterval(refresh, 60000);
  addEventListener('focus', refresh);
  addEventListener('load', () => setTimeout(refresh, 2500));

  // el: container. opts: { uid (member id; omit for "my own thread"), admin (true when the admin writes), canKind (member picks feedback or message) }
  async function thread(el, opts) {
    const admin = !!opts.admin;
    el.innerHTML = `<div class="thread"><div class="tmsgs" aria-live="polite"><p class="hint">Loading…</p></div>
      <form class="tform">${opts.canKind ? '<select name="kind" aria-label="Type"><option value="feedback">Feedback</option><option value="message">Question</option></select>' : ''}
      <textarea name="body" rows="2" maxlength="2000" required placeholder="${admin ? 'Write a message to this member' : 'Write your feedback or question for the admin'}"></textarea>
      <button class="btn" type="submit">Send</button></form></div>`;
    const list = el.querySelector('.tmsgs'), form = el.querySelector('form'), ta = form.body;
    let last = '';
    const draw = async (force) => {
      if (!el.isConnected) return false;
      let rows; try { rows = await store().thread(opts.uid); } catch (e) { list.innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql.</p>`; return false; }
      const sig = rows.length + ':' + (rows.length ? rows[rows.length - 1].id + rows[rows.length - 1].read_at : '');
      if (sig === last && !force) return true; last = sig;
      const stick = list.scrollHeight - list.scrollTop - list.clientHeight < 80 || force;
      list.innerHTML = rows.length ? rows.map(m => {
        const mine = admin ? m.from_admin : !m.from_admin;
        return `<div class="tm ${mine ? 'me' : 'them'}"><div class="tb">${!m.from_admin && m.kind === 'feedback' ? '<em>Feedback</em>' : ''}${body(m.body)}</div><small>${mine ? 'You' : admin ? 'Member' : 'Admin'} · ${esc(when(m.created_at))}${mine && m.read_at ? ' · Seen' : ''}</small></div>`;
      }).join('') : `<p class="hint">${admin ? 'No messages yet. Write the first one below.' : 'No messages yet. Tell us what you like, what is broken, or what you want next.'}</p>`;
      if (stick) list.scrollTop = list.scrollHeight;
      if (rows.some(m => (admin ? !m.from_admin : m.from_admin) && !m.read_at)) { try { await store().markRead(admin ? opts.uid : null); refresh(); } catch (_) { /* later */ } }
      return true;
    };
    await draw(true);
    const timer = setInterval(async () => { if (!(await draw())) clearInterval(timer); }, 15000);
    form.onsubmit = async e => {
      e.preventDefault();
      const text = ta.value.trim(); if (!text) return;
      const btn = form.querySelector('button'); btn.disabled = true;
      try {
        await store().sendMessage({ uid: opts.uid, body: text, kind: form.kind ? form.kind.value : 'message', fromAdmin: admin });
        ta.value = ''; await draw(true); toast(admin ? 'Message sent.' : 'Thanks! Your feedback was sent.');
      } catch (err) { toast(err.message || 'Could not send.', 'err'); }
      btn.disabled = false; ta.focus();
    };
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
    return () => clearInterval(timer);
  }

  // Member page: #/inbox
  async function page(app) {
    const u = window.AV.auth && window.AV.auth.state && window.AV.auth.state.user;
    if (!u) { app.innerHTML = '<div class="box"><h1>Messages</h1><p>Sign in to send feedback or read messages from the admin.</p><p><button class="btn" data-signin>Sign in</button></p></div>'; app.querySelector('[data-signin]').onclick = () => window.AV.auth.gate && window.AV.auth.gate(); return; }
    app.innerHTML = `<section class="inbox-page"><header class="pagehead"><div><h1>Messages and feedback</h1><p>Send feedback any time. Replies from the admin show up here.</p></div></header><div class="box" id="thr"></div></section>`;
    const off = await thread(app.querySelector('#thr'), { canKind: true });
    return off;
  }

  window.AV.inbox = { page, thread, refresh, count: () => counts };
})();
