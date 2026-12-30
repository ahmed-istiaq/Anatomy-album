// Admin screens. Real protection lives in supabase/schema.sql (RLS); this is only the UI.
(function () {
  const { esc, icon, color, time, parseTime, youtubeId, thumb, toast, REGIONS, local } = window.AV;
  const ICONS = ['heart', 'scalpel', 'brain', 'bone'];
  let ctx;

  const tabs = [['', 'Dashboard', 'grid'], ['add', 'Add New Video', 'plus'], ['videos', 'Manage Videos', 'film'], ['categories', 'Manage Categories', 'layers'], ['payments', 'Payments', 'check'], ['members', 'Members', 'star'], ['messages', 'Messages', 'bell'], ['access', 'Free mode', 'gear'], ['manuals', 'Manuals', 'book'], ['analytics', 'Analytics', 'chart'], ['settings', 'Settings', 'gear']];
  const head = (title, sub, actions = '') => `<header class="pagehead"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</header>`;

  async function run(action, message) {
    try { await action(); await ctx.reload(); if (message) toast(message); return true; }
    catch (e) { toast(e.message || 'Something went wrong.', 'err'); return false; }
  }

  async function render(root, parts, context) {
    ctx = context;
    const { store } = ctx;
    const stale = ctx.token();
    if (!root.querySelector('.admin')) root.innerHTML = '<div class="box adm-wait"><p class="hint">Opening admin…</p></div>';
    // Checked once per visit. A slow token refresh must never flash the login form for a real admin.
    let allowed = ctx.adminOk === true || await store.isAdmin();
    if (stale()) return;
    if (!allowed) { await new Promise(r => setTimeout(r, 900)); if (stale()) return; allowed = await store.isAdmin(); if (stale()) return; }
    if (!allowed) { ctx.adminOk = false; return login(root); }
    ctx.adminOk = true;
    if (!ctx.adminLoaded) { await ctx.reload(); ctx.adminLoaded = true; if (stale()) return; }
    const [tab = '', id] = parts;
    const active = tab === 'edit' ? 'videos' : tab;
    const navHtml = () => tabs.map(([k, n, ic]) => `<a href="#/admin${k ? '/' + k : ''}" class="${k === active ? 'on' : ''}">${icon(ic)}<span>${n}</span>${k === 'messages' ? '<b class="nb" data-badge="messages" hidden></b>' : ''}</a>`).join('');
    const again = root.querySelector('.admin .side-nav');
    if (again) {
      // Same admin screen: keep the shell (and the scroll position) and only swap the section.
      again.innerHTML = navHtml();
      { const pn = root.querySelector('#panel'); pn.style.minHeight = pn.offsetHeight + 'px'; pn.innerHTML = ''; setTimeout(() => { pn.style.minHeight = ''; }, 700); }
    } else {
    root.innerHTML = `<div class="admin">
      <aside class="side">
        <div class="side-brand"><span class="mark">${icon('scalpel')}</span><div><strong>Admin Portal</strong><small>Anatomy Album</small></div></div>
        <nav class="side-nav" aria-label="Admin">${navHtml()}</nav>
        <div class="side-foot"><span class="mode ${store.demo ? 'demo' : 'live'}">${store.demo ? 'Demo mode' : 'Live'}</span>
          <button class="linklike" id="logout">${icon('logout')}<span>${store.demo ? 'Exit admin' : 'Logout'}</span></button></div></aside>
      <section class="panel">${store.demo ? '<p class="notice">Demo mode: there is no login, and changes stay in this browser only. Connect Supabase for a real site (see the README).</p>' : ''}<div id="panel"></div></section></div>`;
    root.querySelector('#logout').onclick = async () => { try { await store.signOut(); } finally { ctx.adminOk = false; ctx.adminLoaded = false; location.hash = '#/'; location.reload(); } };
    }
    const panel = root.querySelector('#panel');
    const top = panel.getBoundingClientRect().top;
    if (again && top < 70) panel.scrollIntoView({ block: 'start' });
    if (window.AV.inbox) window.AV.inbox.refresh();
    ({ '': dashboard, add: form, edit: form, videos: manage, categories, payments, members, messages, access, manuals, analytics, settings }[tab] || dashboard)(panel, id);
  }

  function login(root) {
    root.innerHTML = `<form class="box login"><span class="mark big">${icon('scalpel')}</span><h1>Admin Login</h1><p class="fine">Sign in to manage videos, categories and photo cards.</p>
      <label>Email<input name="email" type="email" required autocomplete="username"></label>
      <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
      <button class="btn">Sign in</button><p class="error" role="alert"></p></form>`;
    const f = root.querySelector('form');
    f.onsubmit = async e => {
      e.preventDefault();
      f.querySelector('button').disabled = true;
      try { await ctx.store.signIn(f.elements.email.value.trim(), f.elements.password.value); location.reload(); }
      catch (err) { f.querySelector('.error').textContent = err.message; f.querySelector('button').disabled = false; }
    };
  }

  const stat = (label, value, ic, tone) => `<div class="box stat ${tone}"><i>${icon(ic)}</i><span>${label}</span><b>${value}</b></div>`;
  const totalViews = vs => vs.reduce((n, v) => n + Number(v.views || 0), 0);

  function dashboard(el) {
    const { videos, categories } = ctx.data();
    const recent = [...videos].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5);
    el.innerHTML = `${head('Dashboard', 'A quick look at your library.', `<a class="btn" href="#/admin/add">${icon('plus')} Add video</a>`)}<div class="stats">
      ${stat('Total videos', videos.length, 'film', 't-cyan')}${stat('Total views', totalViews(videos), 'eye', 't-teal')}
      ${stat('Featured', videos.filter(v => v.is_featured).length, 'star', 't-amber')}${stat('Categories', categories.length, 'layers', 't-rose')}</div>
      <div class="box"><div class="box-head"><h2>Recently added</h2><a href="#/admin/videos">View all</a></div>${recent.map(v => `<a class="rec" href="#/admin/edit/${encodeURIComponent(v.id)}"><span class="th">${thumb(v)}</span><span class="rt"><b>${esc(v.title)}</b><small>${esc(v.region)} · ${Number(v.views || 0)} views</small></span><span class="chip ${v.is_published ? 'ok' : 'draft'}">${v.is_published ? 'Published' : 'Draft'}</span></a>`).join('') || '<p>No videos yet.</p>'}</div>`;
  }

  function analytics(el) {
    const { videos, categories } = ctx.data();
    const bars = (title, rows) => {
      const max = Math.max(1, ...rows.map(r => r[1]));
      return `<div class="box"><h2>${title}</h2>${rows.map(([n, c]) => `<div class="hbar"><span>${esc(n)}</span><i><b style="width:${c / max * 100}%"></b></i><em>${c}</em></div>`).join('') || '<p>No data yet.</p>'}</div>`;
    };
    el.innerHTML = `${head('Analytics', 'What students watch the most.')}
      ${bars('Most watched', [...videos].sort((a, b) => b.views - a.views).slice(0, 8).map(v => [v.title, Number(v.views)]))}
      ${bars('Views by category', categories.map(c => [c.name, totalViews(videos.filter(v => v.category_id === c.id))]))}
      ${bars('Videos by region', REGIONS.map(r => [r, videos.filter(v => v.region === r).length]))}`;
  }

  // Resize to max 1280px JPEG before upload.
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choose a JPG, PNG or WebP image.');
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / img.width);
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('Could not process that image.'))), 'image/jpeg', 0.82));
  }

  function form(el, id) {
    const { videos, categories } = ctx.data();
    const v = videos.find(x => x.id === id);
    if (id && !v) { el.innerHTML = '<p>Video not found.</p>'; return; }
    if (!categories.length) { el.innerHTML = '<p>Create a category first. <a href="#/admin/categories">Manage Categories</a></p>'; return; }
    const d = v || { title: '', youtube_id: '', category_id: categories[0].id, region: REGIONS[0], subcategory: '', duration_seconds: 0, display_order: videos.length + 1, description: '', structures: [], clinical_note: '', credit: '', suggestions: [], is_featured: false, is_published: true, thumbnail_url: null };
    const opts = (list, sel) => list.map(([val, name]) => `<option value="${esc(val)}" ${val === sel ? 'selected' : ''}>${esc(name)}</option>`).join('');
    el.innerHTML = `${head(v ? 'Edit Video' : 'Add New Video', v ? 'Change the details, then save.' : 'Paste a YouTube link and fill in the details.')}<div class="two">
    <form class="box grid2 vform">
      <h3 class="sect wide"><i>${icon('film')}</i>Video</h3>
      <label class="wide">Video title<input name="title" required maxlength="200" value="${esc(d.title)}"></label>
      <label class="wide">YouTube URL or video ID<input name="url" value="${d.youtube_id ? 'https://youtu.be/' + esc(d.youtube_id) : ''}" placeholder="https://youtu.be/..."></label>
      <label>Main category<select name="category_id">${opts(categories.map(c => [c.id, c.name]), d.category_id)}</select></label>
      <label>Anatomical region<select name="region">${opts(REGIONS.map(r => [r, r]), d.region)}</select></label>
      <label>Subcategory<input name="subcategory" maxlength="100" value="${esc(d.subcategory)}"></label>
      <label>Duration (mm:ss)<input name="duration" value="${d.duration_seconds ? time(d.duration_seconds) : ''}" placeholder="e.g. 12:34"></label>
      <label>Display order<input name="display_order" type="number" step="1" value="${Number(d.display_order)}"></label>
      <h3 class="sect wide"><i>${icon('book')}</i>Content</h3>
      <label class="wide">Custom thumbnail<input name="file" type="file" accept="image/jpeg,image/png,image/webp"></label>
      <label class="wide">Description<textarea name="description" rows="3" maxlength="4000">${esc(d.description)}</textarea></label>
      <label class="wide">Anatomical structures (separate with commas)<input name="structures" value="${esc((d.structures || []).join(', '))}"></label>
      <label class="wide">Clinical correlation<textarea name="clinical_note" rows="2" maxlength="2000">${esc(d.clinical_note)}</textarea></label>
      <label class="wide">Credit (shown under the video)<textarea name="credit" rows="2" maxlength="500" placeholder="Example: Dissection by Dr. Name. Video edited by Name. Special thanks to Name.">${esc(d.credit || '')}</textarea></label>
      <h3 class="sect wide"><i>${icon('film')}</i>Suggest another video</h3>
      <fieldset class="wide cards-ed"><legend class="sr">Suggested videos</legend>
        <p class="fine">At the time you choose, a small card appears on the player and offers another video. Example: at 2:30 suggest the video about the next organ. Students can close it or tap Watch.</p>
        <div id="sug-rows"></div><div class="row"><button type="button" class="btn ghost" id="sug-add">${icon('plus')} Add a suggestion</button></div></fieldset>
      <h3 class="sect wide"><i>${icon('layers')}</i>Photo cards</h3>
      <fieldset class="wide cards-ed"><legend class="sr">Photo cards</legend>
        <p class="fine">Photo cards show under the video player. Each card is a picture with its description underneath, and students can tap it to flip. Add as many as you like. Pictures are resized automatically.</p>
        <div id="card-rows"></div><div class="row"><label class="btn ghost" for="add-pics">${icon('plus')} Add pictures<input id="add-pics" type="file" multiple accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="btn ghost" id="add-card">${icon('plus')} Add card without picture</button></div></fieldset>
      <h3 class="sect wide"><i>${icon('eye')}</i>Publishing</h3>
      <label class="check"><input type="checkbox" name="is_featured" ${d.is_featured ? 'checked' : ''}> Featured</label>
      <label class="check"><input type="checkbox" name="is_published" ${d.is_published ? 'checked' : ''}> Published</label>
      <label class="check wide"><input type="checkbox" name="notify" ${!v || (v && !v.is_published) ? 'checked' : ''}> <span id="notify-t">Send a phone and browser alert to members when this video is published${v && v.notified_at ? ' (already sent once, this sends it again)' : ''}</span></label>
      ${d.thumbnail_url ? '<label class="check wide"><input type="checkbox" name="clear_thumb"> Remove custom thumbnail and use the YouTube one</label>' : ''}
      <div class="wide row savebar"><button class="btn">Save video</button><a class="btn ghost" href="#/admin/videos">Cancel</a></div>
    </form>
    <div class="box preview-box"><h2>Live preview</h2><div id="preview"></div></div></div>`;
    const f = el.querySelector('form'), preview = el.querySelector('#preview'), field = f.elements;
    let shown, player, durationTyped = false;
    ctx.store.pushCount().then(n => { const t = el.querySelector('#notify-t'); if (t) t.textContent += ` (${n} ${n === 1 ? 'device has' : 'devices have'} alerts on)`; }).catch(() => {});
    // Suggested videos: at a time (m:ss) the player offers another video.
    const sugs = (d.suggestions || []).map(x => ({ at: time(x.at || 0), id: x.id || '', note: x.note || '' }));
    const sugBox = el.querySelector('#sug-rows');
    const others = videos.filter(x => !v || x.id !== v.id);
    const drawSugs = () => {
      sugBox.innerHTML = sugs.map((r, i) => `<div class="sug-row" data-i="${i}"><label>At<input data-s="at" value="${esc(r.at)}" placeholder="2:30" inputmode="numeric" maxlength="8"></label>
        <label>Suggest<select data-s="id"><option value="">Choose a video</option>${others.map(o => `<option value="${esc(o.id)}" ${o.id === r.id ? 'selected' : ''}>${esc(o.title)}</option>`).join('')}</select></label>
        <label>Short line (optional)<input data-s="note" maxlength="80" value="${esc(r.note)}" placeholder="Now see the next organ"></label>
        <button type="button" class="linklike" data-s-del aria-label="Remove suggestion">${icon('trash')}</button></div>`).join('');
    };
    sugBox.oninput = sugBox.onchange = e => { const row = e.target.closest('.sug-row'); if (row && e.target.dataset.s) sugs[row.dataset.i][e.target.dataset.s] = e.target.value; };
    sugBox.onclick = e => { const b = e.target.closest('[data-s-del]'); if (b) { sugs.splice(b.closest('.sug-row').dataset.i, 1); drawSugs(); } };
    el.querySelector('#sug-add').onclick = () => { sugs.push({ at: '', id: '', note: '' }); drawSugs(); };
    drawSugs();
    // Flashcard editor: rows hold the saved picture URL or a newly chosen file.
    const rows = (d.cards || []).map(c => ({ image: c.image || '', file: null, title: c.title || '', text: c.text || '', reveal: c.reveal === 'flip' ? 'flip' : 'below' }));
    const rowBox = el.querySelector('#card-rows');
    const drawRows = () => {
      rowBox.innerHTML = rows.map((r, i) => `<div class="card-row" data-i="${i}"><div class="card-pic">${r.image || r.file ? `<img alt="" src="${esc(r.file ? URL.createObjectURL(r.file) : r.image)}">` : '<span>No picture</span>'}</div>
        <div class="card-fields"><label>Picture<input type="file" data-f="file" accept="image/jpeg,image/png,image/webp"></label>
        <label>Title (optional)<input data-f="title" maxlength="120" value="${esc(r.title)}" placeholder="e.g. Biceps brachii"></label>
        <label>Description<textarea data-f="text" rows="3" maxlength="800" placeholder="Shown under the picture">${esc(r.text)}</textarea></label>
        <label class="check"><input type="checkbox" data-f="reveal" ${r.reveal === 'flip' ? 'checked' : ''}> Hide the description until the card is flipped</label></div>
        <div class="card-tools"><button type="button" data-x="up" aria-label="Move card up" ${i ? '' : 'disabled'}>${icon('up')}</button><button type="button" data-x="down" aria-label="Move card down" ${i < rows.length - 1 ? '' : 'disabled'}>${icon('down')}</button>${r.image || r.file ? '<button type="button" data-x="nopic">No picture</button>' : ''}<button type="button" data-x="del" aria-label="Remove card">${icon('trash')}</button></div></div>`).join('');
    };
    rowBox.oninput = rowBox.onchange = e => {
      const row = e.target.closest('.card-row'); if (!row) return;
      const r = rows[row.dataset.i], k = e.target.dataset.f;
      if (k === 'file') { r.file = e.target.files[0] || null; drawRows(); } else if (k === 'reveal') r.reveal = e.target.checked ? 'flip' : 'below'; else if (k) r[k] = e.target.value;
    };
    rowBox.onclick = e => {
      const b = e.target.closest('button[data-x]'); if (!b) return;
      const i = +b.closest('.card-row').dataset.i, x = b.dataset.x;
      if (x === 'del') rows.splice(i, 1);
      else if (x === 'nopic') { rows[i].image = ''; rows[i].file = null; }
      else { const j = x === 'up' ? i - 1 : i + 1; [rows[i], rows[j]] = [rows[j], rows[i]]; }
      drawRows();
    };
    el.querySelector('#add-card').onclick = () => { rows.push({ image: '', file: null, title: '', text: '', reveal: 'below' }); drawRows(); };
    el.querySelector('#add-pics').onchange = e => {
      for (const file of e.target.files) rows.push({ image: '', file, title: '', text: '', reveal: 'below' });
      e.target.value = ''; drawRows();
    };
    drawRows();
    const note = document.createElement('small');
    field.duration.closest('label').append(note);
    field.duration.addEventListener('input', () => { durationTyped = true; note.textContent = ''; });
    // Ask the YouTube player for the video length, and fill the field unless it was typed by hand.
    async function readDuration(id) {
      note.textContent = 'Reading the length from YouTube...';
      try {
        await ctx.youtubeApi();
        if (id !== shown) return;
        player?.destroy?.();
        player = new YT.Player('pv', {
          videoId: id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { rel: 0, playsinline: 1, origin: location.origin },
          events: {
            onReady: () => {
              let tries = 0;
              const timer = setInterval(() => {
                const seconds = Math.round(player?.getDuration?.() || 0);
                if (id !== shown || !preview.isConnected) return clearInterval(timer);
                if (seconds > 0) {
                  clearInterval(timer);
                  if (durationTyped) { note.textContent = ''; return; }
                  field.duration.value = time(seconds);
                  note.textContent = 'Length filled in from YouTube. You can edit it.';
                } else if (++tries > 20) { clearInterval(timer); note.textContent = 'Could not read the length. Enter it by hand.'; }
              }, 400);
            },
            onError: () => { if (id === shown) note.textContent = 'YouTube cannot play this video here, so the length was not read.'; }
          }
        });
      } catch { if (id === shown) note.textContent = 'Could not reach YouTube. Enter the length by hand.'; }
    }
    const update = () => {
      const yt = youtubeId(field.url.value);
      if (yt !== shown) {
        shown = yt;
        player?.destroy?.(); player = null; note.textContent = '';
        preview.innerHTML = yt ? '<div class="thumb"><div id="pv"></div></div>'
          : `<div class="thumb">${d.thumbnail_url ? thumb(d) : '<span class="noimg">Add a YouTube link to see the preview</span>'}</div>`;
        preview.insertAdjacentHTML('beforeend', '<p class="title"></p>');
        if (yt) readDuration(yt);
      }
      preview.querySelector('.title').textContent = field.title.value || 'Untitled';
    };
    f.addEventListener('input', update);
    update();
    f.onsubmit = async e => {
      e.preventDefault();
      const raw = field.url.value.trim(), yt = youtubeId(raw), dur = field.duration.value.trim();
      if (raw && !yt) return toast('That YouTube link is not valid.', 'err');
      if (dur && parseTime(dur) === null) return toast('Enter duration as mm:ss or h:mm:ss.', 'err');
      if (!field.title.value.trim()) return toast('Enter a title.', 'err');
      for (const [n, r] of rows.entries()) {
        if (!r.image && !r.file && !r.title.trim() && !r.text.trim()) return toast(`Card ${n + 1} is empty. Add a picture or a description, or remove it.`, 'err');
      }
      for (const [n, r] of sugs.entries()) {
        if (parseTime(r.at) === null || !r.id) return toast(`Suggestion ${n + 1}: enter a time like 2:30 and choose a video.`, 'err');
      }
      const button = f.querySelector('button');
      button.disabled = true;
      let savedRows = null;
      const saved = await run(async () => {
        let url = field.clear_thumb?.checked ? null : d.thumbnail_url;
        if (field.file.files[0]) url = await ctx.store.uploadThumbnail(await shrink(field.file.files[0]));
        const cards = [];
        for (const r of rows) cards.push({ image: r.file ? await ctx.store.uploadThumbnail(await shrink(r.file)) : r.image, title: r.title.trim(), text: r.text.trim(), reveal: r.reveal });
        savedRows = await ctx.store.saveVideo({
          ...(cards.length || (v && v.cards && v.cards.length) ? { cards } : {}),
          ...(sugs.length || (v && v.suggestions && v.suggestions.length) ? { suggestions: sugs.map(r => ({ at: parseTime(r.at), id: r.id, ...(r.note.trim() ? { note: r.note.trim() } : {}) })).sort((a, b) => a.at - b.at) } : {}),
          ...(v ? { id: v.id } : {}),
          title: field.title.value.trim(), youtube_id: yt, category_id: field.category_id.value, region: field.region.value,
          subcategory: field.subcategory.value.trim(), duration_seconds: dur ? parseTime(dur) : 0,
          display_order: parseInt(field.display_order.value, 10) || 0, description: field.description.value.trim(),
          structures: field.structures.value.split(',').map(s => s.trim()).filter(Boolean),
          clinical_note: field.clinical_note.value.trim(), thumbnail_url: url,
          ...((field.credit.value.trim() || (v && v.credit)) ? { credit: field.credit.value.trim() } : {}),
          is_featured: field.is_featured.checked, is_published: field.is_published.checked
        });
      }, 'Video saved.');
      if (saved && field.notify.checked && field.is_published.checked) {
        const vid = (v && v.id) || (savedRows && savedRows[0] && savedRows[0].id);
        try {
          const r = await ctx.store.notifyVideo(vid, !!(v && v.notified_at));
          if (r && r.demo) toast('Alerts are not sent in demo mode.');
          else toast(r.devices ? `Alert sent to ${r.sent} of ${r.devices} devices.` : 'Saved. No one has turned on alerts yet.');
        } catch (e) { toast('Saved, but the alert was not sent: ' + (e.message || 'unknown error'), 'err'); }
      }
      if (saved) location.hash = '#/admin/videos'; else button.disabled = false;
    };
  }


  // ----- Payments and members (trial, bKash, free access) -----
  const stamp = iso => iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  const day = iso => iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const badge = st => `<span class="pbadge ${st}">${esc(st)}</span>`;

  async function payments(el) {
    el.innerHTML = head('Payments', 'Check each bKash Transaction ID in your bKash app, then approve. Approving adds 30 days.') + '<div class="box"><p>Loading…</p></div>';
    let rows, show = 'pending';
    try { rows = await ctx.store.adminPayments(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    const draw = () => {
      const list = rows.filter(r => show === 'all' || r.status === 'pending');
      const pend = rows.filter(r => r.status === 'pending').length;
      el.innerHTML = head('Payments', 'Check each bKash Transaction ID in your bKash app, then approve. Approving adds 30 days.') +
        `<div class="toolbar"><div class="seg" role="tablist"><button class="${show === 'pending' ? 'on' : ''}" data-show="pending">Pending (${pend})</button><button class="${show === 'all' ? 'on' : ''}" data-show="all">All</button></div></div>
        <div class="box tablebox">${list.length ? `<table><thead><tr><th>Member</th><th>Transaction ID</th><th>Paid from</th><th>Sent</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${list.map(r => `<tr data-id="${esc(r.id)}"><td data-l="Member"><b>${esc(r.full_name || 'No name')}</b><br><small>${esc(r.email)}${r.institution ? ' · ' + esc(r.institution) : ''}</small></td>
          <td data-l="Transaction ID"><code>${esc(r.trx_id)}</code> <small>৳${esc(r.amount)}</small></td><td data-l="Paid from">${esc(r.sender || 'Not given')}</td><td data-l="Sent">${esc(stamp(r.created_at))}</td>
          <td data-l="Status">${badge(r.status)}${r.note ? `<br><small>${esc(r.note)}</small>` : ''}</td>
          <td class="acts">${r.status === 'pending' ? '<button class="gbtn pri" data-act="ok">Approve +30 days</button><button class="gbtn" data-act="no">Reject</button>' : ''}</td></tr>`).join('')}</tbody></table>` : `<p>${show === 'pending' ? 'No payments are waiting.' : 'No payments yet.'}</p>`}</div>`;
      el.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { show = b.dataset.show; draw(); });
      el.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
        const id = b.closest('tr').dataset.id, r = rows.find(x => x.id === id);
        let done;
        if (b.dataset.act === 'ok') {
          if (!confirm(`Approve ${r.trx_id} for ${r.full_name || r.email}? This gives 30 days of access.`)) return;
          done = () => ctx.store.approvePayment(id);
        } else {
          const why = prompt('Reason to show the member (for example: Transaction ID not found):', 'Transaction ID not found in bKash.');
          if (why === null) return;
          done = () => ctx.store.rejectPayment(id, why.trim());
        }
        b.disabled = true;
        try { await done(); rows = await ctx.store.adminPayments(); toast(b.dataset.act === 'ok' ? 'Approved. Access added.' : 'Rejected.'); draw(); }
        catch (e) { toast(e.message || 'Something went wrong.', 'err'); b.disabled = false; }
      });
    };
    draw();
  }

  // ----- Manuals (VisceraX guides kept in the private Supabase bucket) -----
  const webp = (file, max = 1600) => file.type === 'image/webp' ? Promise.resolve(file) : new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('Could not convert ' + file.name)); }, 'image/webp', 0.86);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read ' + file.name)); };
    img.src = url;
  });
  const natural = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

  async function manuals(el, id) {
    el.innerHTML = head('Manuals', 'Guides like VisceraX. Files stay private and only members with access can open them.') + '<div class="box"><p>Loading…</p></div>';
    let rows;
    try { rows = await ctx.store.manuals(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    const done = () => { if (window.AV.manuals && window.AV.manuals.reset) window.AV.manuals.reset(); };
    const list = () => {
      el.innerHTML = head('Manuals', 'Guides like VisceraX. Files stay private and only members with access can open them.') +
        `<div class="toolbar"><button class="btn" id="mnew">${icon('plus')} New manual</button></div>
        <div class="box tablebox">${rows.length ? `<table><thead><tr><th>Manual</th><th>Pages</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(m => `<tr data-id="${esc(m.id)}"><td data-l="Manual"><b>${esc(m.title)}</b><br><small>${esc(m.id)}</small></td><td data-l="Pages">${m.pages}</td><td data-l="Status"><span class="pbadge ${m.is_published ? 'approved' : 'pending'}">${m.is_published ? 'published' : 'hidden'}</span></td><td class="acts"><button class="gbtn" data-e="1">Edit</button><button class="gbtn danger" data-x="1">Delete</button></td></tr>`).join('')}</tbody></table>` : '<p>No manuals yet. Press New manual to add one.</p>'}</div>`;
      el.querySelector('#mnew').onclick = () => form(null);
      el.querySelectorAll('[data-e]').forEach(b => b.onclick = () => form(rows.find(x => x.id === b.closest('tr').dataset.id)));
      el.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
        const m = rows.find(x => x.id === b.closest('tr').dataset.id);
        if (!confirm(`Delete "${m.title}" and all its files? This cannot be undone.`)) return;
        b.disabled = true;
        try { await ctx.store.deleteManual(m.id); rows = rows.filter(x => x !== m); done(); toast('Manual deleted.'); list(); } catch (e) { toast(e.message || 'Something went wrong.', 'err'); b.disabled = false; }
      });
    };
    const form = m => {
      const n = m || { id: '', title: '', subtitle: '', description: '', topics: [], pages: 1, author: '', thanks: [], credit: '', brand: '', headline: '', tagline: '', highlights: [], sort_order: rows.length + 1, is_published: true };
      const hl = (n.highlights || []).map(h => `${h.page}: ${h.label}`).join('\n');
      el.innerHTML = head(m ? 'Edit manual' : 'New manual', 'Pick the page images in order (p1, p2, p3 …) and the PDF. Images are converted to WebP before upload.') +
        `<form class="box form" id="mf" novalidate>
          <label>ID (letters, numbers and dashes; cannot change later)<input name="id" value="${esc(n.id)}" ${m ? 'readonly' : ''} required placeholder="visceraX-part-2"></label>
          <label>Title<input name="title" value="${esc(n.title)}" required></label>
          <label>Subtitle<input name="subtitle" value="${esc(n.subtitle)}"></label>
          <label>Description<textarea name="description" rows="3">${esc(n.description)}</textarea></label>
          <label>Topics (one per line)<textarea name="topics" rows="3">${esc((n.topics || []).join('\n'))}</textarea></label>
          <label>Author<input name="author" value="${esc(n.author)}"></label>
          <label>Special thanks (one name per line)<textarea name="thanks" rows="3">${esc((n.thanks || []).join('\n'))}</textarea></label>
          <label>Credit line (shown when there is no author)<input name="credit" value="${esc(n.credit)}"></label>
          <label>Brand name on the home page<input name="brand" value="${esc(n.brand)}"></label>
          <label>Home page headline<input name="headline" value="${esc(n.headline)}"></label>
          <label>Home page tagline<input name="tagline" value="${esc(n.tagline)}"></label>
          <label>Home page slider pages (one per line, like “3: Spleen and liver”)<textarea name="highlights" rows="5">${esc(hl)}</textarea></label>
          <label>Page images ${m ? '(leave empty to keep the current pages)' : ''}<input type="file" name="pages" accept="image/*" multiple></label>
          <label>Cover image (optional, page 1 is used if empty)<input type="file" name="cover" accept="image/*"></label>
          <label>PDF ${m ? '(leave empty to keep the current PDF)' : ''}<input type="file" name="pdf" accept="application/pdf"></label>
          <label class="check"><input type="checkbox" name="pub" ${n.is_published ? 'checked' : ''}> Published (members can see it)</label>
          <p class="hint" id="mstat" role="status"></p>
          <div class="row"><button class="btn" type="submit">Save manual</button><button class="btn ghost" type="button" id="mback">Cancel</button></div></form>`;
      el.querySelector('#mback').onclick = list;
      const stat = el.querySelector('#mstat');
      el.querySelector('#mf').onsubmit = async ev => {
        ev.preventDefault();
        const f = ev.target, g = k => f.elements[k], btn = f.querySelector('[type=submit]');
        const id = g('id').value.trim();
        if (!/^[A-Za-z0-9-]{3,60}$/.test(id)) return toast('ID needs 3 to 60 letters, numbers or dashes.', 'err');
        if (!g('title').value.trim()) return toast('Add a title.', 'err');
        const imgs = [...g('pages').files].sort(natural), cover = g('cover').files[0], pdf = g('pdf').files[0];
        if (!m && !imgs.length) return toast('Choose the page images.', 'err');
        if (pdf && pdf.size > 30e6) return toast('The PDF is over 30 MB.', 'err');
        const hs = lines(g('highlights').value).map(l => { const x = l.match(/^(\d+)\s*[:\-]\s*(.+)$/); return x && { page: +x[1], label: x[2].trim() }; });
        if (hs.includes(null)) return toast('Slider lines must look like “3: Spleen and liver”.', 'err');
        const pages = imgs.length || (m ? m.pages : 1);
        if (hs.some(h => h.page < 1 || h.page > pages)) return toast('A slider page number is outside the page count.', 'err');
        btn.disabled = true;
        try {
          for (let i = 0; i < imgs.length; i++) {
            stat.textContent = `Uploading page ${i + 1} of ${imgs.length}…`;
            await ctx.store.uploadManualFile(id, `p${String(i + 1).padStart(2, '0')}.webp`, await webp(imgs[i]), 'image/webp');
          }
          if (cover) { stat.textContent = 'Uploading cover…'; await ctx.store.uploadManualFile(id, 'cover.webp', await webp(cover, 900), 'image/webp'); }
          if (pdf) { stat.textContent = 'Uploading PDF…'; await ctx.store.uploadManualFile(id, 'guide.pdf', pdf, 'application/pdf'); }
          stat.textContent = 'Saving details…';
          const row = { id, title: g('title').value.trim(), subtitle: g('subtitle').value.trim(), description: g('description').value.trim(), topics: lines(g('topics').value), pages, author: g('author').value.trim(), thanks: lines(g('thanks').value), credit: g('credit').value.trim(), brand: g('brand').value.trim(), headline: g('headline').value.trim(), tagline: g('tagline').value.trim(), highlights: hs, sort_order: n.sort_order, is_published: g('pub').checked };
          await ctx.store.saveManual(row);
          rows = await ctx.store.manuals(); done(); toast('Manual saved.'); list();
        } catch (e) { stat.textContent = ''; toast(e.message || 'Something went wrong.', 'err'); btn.disabled = false; }
      };
    };
    list();
  }

  // The switch that turns the whole trial and payment system off. While it is on, everyone signed in has full access.
  async function access(el) {
    el.innerHTML = head('Free mode', 'Turn the free trial and payments off for everyone.') + '<div class="box"><p>Loading…</p></div>';
    let on;
    try { on = await ctx.store.freeMode(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    const draw = () => {
      el.innerHTML = head('Free mode', 'Turn the free trial and payments off for everyone.') + `<div class="box freebox ${on ? 'on' : ''}">
        <div class="fb-row"><div><h2>${on ? 'Free mode is ON' : 'Free mode is OFF'}</h2>
          <p>${on ? 'Every signed-in person can watch every video, use the 3D body and read the full VisceraX guide. The free trial, the countdown, the unlock banner and the Membership page are hidden.' : 'The free trial and paid membership work as normal.'}</p></div>
          <button type="button" class="fb-switch" role="switch" aria-checked="${on}" aria-label="Free mode"><i></i></button></div>
        <ul class="fine"><li>You can switch it back at any time. Trial dates and paid time stay saved.</li><li>People already on the site see the change the next time they open or refresh it.</li><li>Payments sent while free mode is on still reach the Payments tab.</li></ul>
        <p class="error" role="alert"></p></div>`;
      const b = el.querySelector('.fb-switch');
      b.onclick = async () => {
        b.disabled = true;
        try { await ctx.store.setFreeMode(!on); on = !on; toast(on ? 'Free mode is on. Everything is free.' : 'Free mode is off.'); draw(); }
        catch (e) { el.querySelector('.error').textContent = e.message; b.disabled = false; }
      };
    };
    draw();
  }

  async function members(el, mid) {
    if (mid) return memberDetail(el, mid);
    el.innerHTML = head('Members', 'Open a member to see and edit everything, or give free access.') + '<div class="box"><p>Loading…</p></div>';
    let rows;
    try { rows = await ctx.store.adminMembers(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    let term = '', filter = 'all';
    const until = m => m.unlimited ? 'Never ends' : m.status === 'paid' ? 'Until ' + day(m.access_until) : m.status === 'trial' ? 'Trial until ' + day(m.trial_ends_at) : 'Ended ' + day(m.access_until && Date.parse(m.access_until) > Date.parse(m.trial_ends_at) ? m.access_until : m.trial_ends_at);
    const draw = (keep) => {
      const list = rows.filter(m => (filter === 'all' || m.status === filter) && `${m.full_name} ${m.email} ${m.institution} ${m.country || ''}`.toLowerCase().includes(term));
      const count = st => rows.filter(m => m.status === st).length;
      el.innerHTML = head('Members', 'Open a member to see and edit everything, or give free access.') +
        `<div class="toolbar"><label class="search">${icon('search')}<input id="mq" type="search" placeholder="Search name, email, college or country" value="${esc(term)}"></label>
        <div class="seg">${[['all', 'All ' + rows.length], ['trial', 'Trial ' + count('trial')], ['paid', 'Paid ' + count('paid')], ['unlimited', 'Unlimited ' + count('unlimited')], ['expired', 'Expired ' + count('expired')]].map(([k, n]) => `<button class="${filter === k ? 'on' : ''}" data-f="${k}">${n}</button>`).join('')}</div></div>
        <div class="box tablebox">${list.length ? `<table><thead><tr><th>Member</th><th>Joined</th><th>Access</th><th>Library</th><th>Give access</th></tr></thead><tbody>
        ${list.map(m => `<tr data-id="${esc(m.id)}"><td data-l="Member"><a class="mrow" href="#/admin/members/${esc(m.id)}">${avatar(m)}<span><b>${esc(m.full_name || 'No name')}</b>${m.unread > 0 ? ` <span class="nb">${m.unread}</span>` : ''}<br><small>${esc(m.email)}${m.institution ? ' · ' + esc(m.institution) : ''}</small></span></a></td>
          <td data-l="Joined">${esc(day(m.created_at))}</td><td data-l="Access">${badge(m.status)}<br><small>${esc(until(m))}</small></td>
          <td data-l="Library"><a href="#/admin/members/${esc(m.id)}">${m.uploads || 0} book${m.uploads == 1 ? '' : 's'}</a></td>
          <td class="acts grant"><a class="gbtn" href="#/admin/members/${esc(m.id)}">Details</a><button class="gbtn" data-g="7">+7 days</button><button class="gbtn" data-g="30">+1 month</button><button class="gbtn" data-g="365">+1 year</button><button class="gbtn" data-g="u">Unlimited</button><button class="gbtn danger" data-g="x">Revoke</button></td></tr>`).join('')}</tbody></table>` : '<p>No members found.</p>'}</div>`;
      const q = el.querySelector('#mq');
      q.oninput = () => { term = q.value.trim().toLowerCase(); draw(true); };
      if (keep) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
      el.querySelectorAll('[data-g]').forEach(b => b.onclick = async () => {
        const id = b.closest('tr').dataset.id, m = rows.find(x => x.id === id), g = b.dataset.g, who = m.full_name || m.email;
        let run, msg;
        if (g === 'x') { if (!confirm(`Take away all access from ${who}? They will see the payment screen at once.`)) return; run = () => ctx.store.revokeAccess(id); msg = 'Access removed.'; }
        else if (g === 'u') { if (!confirm(`Give ${who} unlimited free access?`)) return; run = () => ctx.store.grantAccess(id, 0, true); msg = 'Unlimited access given.'; }
        else { run = () => ctx.store.grantAccess(id, +g, false); msg = `Added ${g === '7' ? '7 days' : g === '30' ? '1 month' : '1 year'}.`; }
        b.disabled = true;
        try { await run(); rows = await ctx.store.adminMembers(); toast(msg); draw(); }
        catch (e) { toast(e.message || 'Something went wrong.', 'err'); b.disabled = false; }
      });
    };
    draw();
  }


  const avatar = (m, big) => m.avatar_url ? `<img class="mav${big ? ' big' : ''}" src="${esc(m.avatar_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="mav${big ? ' big' : ''} ph">${esc(((m.full_name || m.email || '?')[0] || '?').toUpperCase())}</span>`;
  const bytes = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n ? n + ' B' : '';
  const dstr = iso => { if (!iso) return ''; const d = new Date(iso), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

  async function memberDetail(el, mid) {
    el.innerHTML = head('Member', '') + '<div class="box"><p>Loading…</p></div>';
    let rows; try { rows = await ctx.store.adminMembers(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    const m = rows.find(x => x.id === mid);
    if (!m) { el.innerHTML = head('Member', '') + '<div class="box"><p>Member not found. <a href="#/admin/members">Back to members</a></p></div>'; return; }
    let uploads = []; try { uploads = await ctx.store.adminUploads(mid); } catch (_) { /* table not created yet */ }
    const years = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Intern', 'Graduate'];
    const until = m.unlimited ? 'Never ends' : m.status === 'paid' ? 'Until ' + day(m.access_until) : m.status === 'trial' ? 'Trial until ' + day(m.trial_ends_at) : 'Ended';
    el.innerHTML = `<a class="backlink" href="#/admin/members">${icon('back')} All members</a>
      <header class="mhead">${avatar(m, true)}<div><h1>${esc(m.full_name || 'No name')}</h1><p>${esc(m.email)}${m.is_admin ? ' · <b>Admin</b>' : ''}</p><p>${badge(m.status)} <small>${esc(until)} · Joined ${esc(day(m.created_at))}${m.completed ? '' : ' · Profile not finished'}</small></p></div></header>
      <div class="two mdet">
        <form class="box grid2 vform" id="mform">
          <h3 class="sect wide"><i>${icon('star')}</i>Profile</h3>
          <label class="wide">Full name<input name="full_name" maxlength="120" value="${esc(m.full_name)}"></label>
          <label>Role<input name="role" maxlength="40" value="${esc(m.role)}"></label>
          <label>Study year<input name="study_year" maxlength="40" list="yrs" value="${esc(m.study_year)}"><datalist id="yrs">${years.map(y => `<option value="${y}">`).join('')}</datalist></label>
          <label class="wide">College / institution<input name="institution" maxlength="160" value="${esc(m.institution)}"></label>
          <label>Country<input name="country" maxlength="80" value="${esc(m.country || '')}"></label>
          <label>Interests (comma separated)<input name="interests" value="${esc((m.interests || []).join(', '))}"></label>
          <label class="wide">Profile picture link<input name="avatar_url" maxlength="500" value="${esc(m.avatar_url || '')}" placeholder="Empty means no picture"></label>
          <label>Trial ends<input type="date" name="trial_ends_at" value="${esc(dstr(m.trial_ends_at))}"></label>
          <label>Paid access until<input type="date" name="access_until" value="${esc(dstr(m.access_until))}"></label>
          <label class="check wide"><span><input type="checkbox" name="unlimited" ${m.unlimited ? 'checked' : ''}> Unlimited free access</span></label>
          <label class="check wide"><span><input type="checkbox" name="completed" ${m.completed ? 'checked' : ''}> Profile completed (turn off to make them fill the form again)</span></label>
          <p class="error wide" id="merr"></p>
          <div class="wide row"><button class="btn" type="submit">Save changes</button><button class="btn ghost" type="button" id="rmav">Remove picture</button></div>
        </form>
        <div class="stack">
          <section class="box"><h3 class="sect"><i>${icon('book')}</i>Library uploads <span class="count">${uploads.length}</span></h3>
            ${uploads.length ? `<ul class="uplist">${uploads.map(u => `<li><b>${esc(u.title)}</b><small>${esc(String(u.kind || '').toUpperCase())}${u.pages ? ' · ' + u.pages + ' pages' : ''}${u.size_bytes ? ' · ' + bytes(+u.size_bytes) : ''} · ${esc(day(u.created_at))}</small>${/^https:\/\//.test(u.drive_url || '') ? `<a href="${esc(u.drive_url)}" target="_blank" rel="noopener">Open in Drive</a>` : ''}</li>`).join('')}</ul>` : '<p class="hint">This member has not added a book to the library yet.</p>'}</section>
          <section class="box"><h3 class="sect"><i>${icon('bell')}</i>Message this member</h3><p class="hint">They get a notification on their device if they turned alerts on.</p><div id="thr"></div></section>
        </div></div>`;
    const f = el.querySelector('#mform'), err = el.querySelector('#merr');
    const dateVal = v => v ? new Date(v + 'T23:59:00').toISOString() : null;
    f.onsubmit = async e => {
      e.preventDefault(); err.textContent = '';
      const d = new FormData(f), b = f.querySelector('button[type=submit]'); b.disabled = true;
      try {
        await ctx.store.updateMember(mid, {
          full_name: d.get('full_name').trim(), role: d.get('role').trim(), study_year: d.get('study_year').trim(), institution: d.get('institution').trim(), country: d.get('country').trim(),
          interests: d.get('interests').split(',').map(x => x.trim()).filter(Boolean), avatar_url: d.get('avatar_url').trim(),
          trial_ends_at: dateVal(d.get('trial_ends_at')), access_until: dateVal(d.get('access_until')), unlimited: !!d.get('unlimited'), completed: !!d.get('completed') });
        toast('Member saved.'); memberDetail(el, mid);
      } catch (x) { err.textContent = x.message || 'Could not save.'; b.disabled = false; }
    };
    el.querySelector('#rmav').onclick = () => { f.avatar_url.value = ''; toast('Picture cleared. Press Save changes.'); };
    const off = await window.AV.inbox.thread(el.querySelector('#thr'), { uid: mid, admin: true });
    if (off) { const stop = () => { off(); removeEventListener('hashchange', stop); }; addEventListener('hashchange', stop); }
  }

  async function messages(el, mid) {
    if (mid) {
      let who = {}; try { who = (await ctx.store.adminMembers()).find(x => x.id === mid) || {}; } catch (_) { /* ignore */ }
      el.innerHTML = `<a class="backlink" href="#/admin/messages">${icon('back')} All messages</a><header class="mhead">${avatar(who, true)}<div><h1>${esc(who.full_name || 'Member')}</h1><p>${esc(who.email || '')}</p><p><a href="#/admin/members/${esc(mid)}">Open full member details</a></p></div></header><div class="box" id="thr"></div>`;
      const off = await window.AV.inbox.thread(el.querySelector('#thr'), { uid: mid, admin: true });
      if (off) { const stop = () => { off(); removeEventListener('hashchange', stop); }; addEventListener('hashchange', stop); }
      return;
    }
    el.innerHTML = head('Messages', 'Feedback from members and your replies. Start a new message from a member page.') + '<div class="box"><p>Loading…</p></div>';
    let rows; try { rows = await ctx.store.adminThreads(); } catch (e) { el.querySelector('.box').innerHTML = `<p class="error">${esc(e.message)}. Run the latest supabase/schema.sql in the Supabase SQL Editor.</p>`; return; }
    el.querySelector('.box').outerHTML = rows.length ? `<div class="box tlist">${rows.map(t => `<a class="trow${t.unread > 0 ? ' unread' : ''}" href="#/admin/messages/${esc(t.user_id)}">${avatar(t)}<span><b>${esc(t.full_name || t.email || 'Member')}</b><small>${t.last_from_admin ? 'You: ' : ''}${esc(String(t.last_body).slice(0, 110))}</small></span><em>${esc(day(t.last_at))}${t.unread > 0 ? ` <span class="nb">${t.unread}</span>` : ''}</em></a>`).join('')}</div>`
      : '<div class="box"><p class="hint">No messages yet. Members can send feedback from the account menu, or open a member and write to them.</p></div>';
  }

  function manage(el) {
    el.innerHTML = `${head('Manage Videos', 'Reorder, publish, feature or edit.', `<a class="btn" href="#/admin/add">${icon('plus')} Add video</a>`)}<div class="toolbar"><label class="search">${icon('search')}<input id="q" type="search" placeholder="Search videos" aria-label="Search videos"></label><span class="count" id="count"></span></div><div class="box scroll table-card" id="table"></div>`;
    const q = el.querySelector('#q'), box = el.querySelector('#table');
    const sorted = () => [...ctx.data().videos].sort((a, b) => a.display_order - b.display_order || a.created_at.localeCompare(b.created_at));
    const draw = () => {
      const { categories } = ctx.data();
      const term = q.value.trim().toLowerCase();
      const countEl = el.querySelector('#count');
      const list = sorted().filter(v => `${v.title} ${v.region}`.toLowerCase().includes(term));
      countEl.textContent = `${list.length} video${list.length === 1 ? '' : 's'}`;
      box.innerHTML = list.length ? `<table><thead><tr><th>Order</th><th>Video</th><th>Category</th><th>Region</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${list.map(v => `<tr data-id="${esc(v.id)}">
          <td data-l="Order" class="ord"><button data-act="up" aria-label="Move up" ${term ? 'disabled' : ''}>${icon('up')}</button><button data-act="down" aria-label="Move down" ${term ? 'disabled' : ''}>${icon('down')}</button></td>
          <td data-l="Video" class="vtd"><div class="vcell"><span class="th">${thumb(v)}</span><span class="rt"><b>${esc(v.title)}</b>${v.youtube_id ? '' : ' <small class="warn">no video link</small>'}</span></div></td>
          <td data-l="Category">${esc(categories.find(c => c.id === v.category_id)?.name)}</td><td data-l="Region">${esc(v.region)}</td><td data-l="Duration">${time(v.duration_seconds)}</td>
          <td data-l="Status"><button data-act="publish" class="pill chip ${v.is_published ? 'ok' : 'draft'}">${v.is_published ? 'Published' : 'Draft'}</button></td>
          <td class="nowrap acts"><button data-act="feature" aria-label="Toggle featured" aria-pressed="${v.is_featured}" class="${v.is_featured ? 'on' : ''}">${icon('star', v.is_featured)}</button>
            <a href="#/admin/edit/${encodeURIComponent(v.id)}" aria-label="Edit">${icon('edit')}</a><button data-act="delete" aria-label="Delete">${icon('trash')}</button></td></tr>`).join('')}
        </tbody></table>` : '<p>No videos found.</p>';
    };
    q.oninput = draw;
    let busy = false;
    box.onclick = async e => {
      const b = e.target.closest('[data-act]');
      if (!b || busy) return;
      const list = sorted(), i = list.findIndex(v => v.id === b.closest('tr').dataset.id), v = list[i], act = b.dataset.act;
      if (act === 'delete' && !confirm(`"${v.title}" will be deleted. This cannot be undone. Continue?`)) return;
      busy = true;
      if (act === 'delete') await run(() => ctx.store.deleteVideo(v.id), 'Video deleted.');
      if (act === 'feature') await run(() => ctx.store.saveVideo({ id: v.id, is_featured: !v.is_featured }));
      if (act === 'publish') await run(() => ctx.store.saveVideo({ id: v.id, is_published: !v.is_published }));
      if (act === 'up' || act === 'down') {
        const j = i + (act === 'up' ? -1 : 1);
        if (list[j]) {
          [list[i], list[j]] = [list[j], list[i]];
          await run(async () => { for (const [n, x] of list.entries()) if (x.display_order !== n + 1) await ctx.store.saveVideo({ id: x.id, display_order: n + 1 }); });
        }
      }
      busy = false;
      draw();
    };
    draw();
  }

  function categories(el, editing) {
    const { categories: cats, videos } = ctx.data();
    const c = cats.find(x => x.id === editing);
    el.innerHTML = `${head('Manage Categories', 'Group videos into sections students can browse.')}<div class="two"><div class="box">${cats.map(x => `<div class="line" style="--accent:${color(x.accent)}" data-id="${esc(x.id)}">
        <span class="cat"><i class="dot">${icon(x.icon)}</i><span class="rt"><b>${esc(x.name)}</b><small>${videos.filter(v => v.category_id === x.id).length} videos</small></span></span>
        <span class="acts"><a href="#/admin/categories/${encodeURIComponent(x.id)}" aria-label="Edit">${icon('edit')}</a><button data-del aria-label="Delete">${icon('trash')}</button></span></div>`).join('') || '<p>No categories yet.</p>'}</div>
      <form class="box grid2"><h2 class="wide">${c ? 'Edit category' : 'New category'}</h2>
        <label class="wide">Name<input name="title" required maxlength="80" value="${esc(c?.name)}"></label>
        <label class="wide">Description<textarea name="description" rows="3" maxlength="500">${esc(c?.description)}</textarea></label>
        <label>Icon<select name="glyph">${ICONS.map(i => `<option ${c?.icon === i ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
        <label>Accent color<input name="accent" type="color" value="${color(c?.accent)}"></label>
        <div class="wide row"><button class="btn">Save</button>${c ? '<a class="btn ghost" href="#/admin/categories">Cancel</a>' : ''}</div></form></div>`;
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (confirm('Delete this category?') && await run(() => ctx.store.deleteCategory(b.closest('[data-id]').dataset.id), 'Category deleted.')) ctx.rerender();
    });
    const f = el.querySelector('form');
    f.onsubmit = async e => {
      e.preventDefault();
      const name = f.elements.title.value.trim();
      const slug = c?.slug || name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
      if (!slug) return toast('Enter a name.', 'err');
      if (await run(() => ctx.store.saveCategory({ ...(c ? { id: c.id } : {}), name, slug, description: f.elements.description.value.trim(), icon: f.elements.glyph.value, accent: f.elements.accent.value, sort_order: c?.sort_order ?? cats.length + 1 }), 'Category saved.')) {
        if (c) location.hash = '#/admin/categories'; else ctx.rerender();
      }
    };
  }

  function settings(el) {
    const { store } = ctx;
    el.innerHTML = `${head('Settings', 'Account and demo options.')}${store.demo ? `<div class="box"><p>Resetting removes the videos and categories you added in demo mode.</p><button class="btn ghost" id="reset">Reset demo data</button></div>`
      : `<form class="box login"><h2>Change password</h2><label>New password<input name="password" type="password" minlength="8" required autocomplete="new-password"></label><button class="btn">Update</button></form>`}`;
    if (store.demo) el.querySelector('#reset').onclick = () => { if (confirm('Reset demo data?')) { local.set('av_demo_db', null); location.reload(); } };
    else el.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = e.target; if (await run(() => store.changePassword(f.elements.password.value), 'Password updated.')) f.reset(); };
  }

  window.AV.admin = { render };
})();
