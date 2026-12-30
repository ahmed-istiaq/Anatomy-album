// Shared helpers: escaping, icons, cards, toasts.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const paths = {
    play: '<path d="M7 4v16l13-8z"/>', pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>', arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>', back: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    volume: '<path d="M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 0 1 0 8"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zm13 0 5 6m0-6-5 6"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', theater: '<path d="M3 6h18v12H3z"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 6 2.500 7.500 2.500 7.500h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.500 4.400 1.100 6.200L12 17.300l-5.600 2.900 1.100-6.200L3 9.600l6.200-.9z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', film: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    home: '<path d="M4 11 12 4l8 7M6 10v10h12V10"/>', book: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h10"/>', layers: '<path d="m12 3 9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>', download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>', plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>', trash: '<path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13"/>',
    up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    replay: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5"/>',
    rewind: '<path d="M11 6 5 12l6 6M19 6l-6 6 6 6"/>', forward: '<path d="M13 6l6 6-6 6M5 6l6 6-6 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
    shuffle: '<path d="M3 7h4l9 10h5M3 17h4l3-3.5M14 9l2-2h5m-3-3 3 3-3 3m0 4 3 3-3 3"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    heart: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
    scalpel: '<path d="m4 20 8-8m0 0 6-8c2 2 2 5 0 8l-3 3z"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 4 4 4 0 0 0 0 7 3 3 0 0 0 6 2V6a3 3 0 0 0-3-2zm6 0a3 3 0 0 1 3 4 4 4 0 0 1 0 7 3 3 0 0 1-6 2"/>',
    bone: '<path d="M8 16l8-8M6 14a2.500 2.500 0 1 0 1 4 2.500 2.500 0 1 0 4 1l-1-2M18 10a2.500 2.500 0 1 0-1-4 2.500 2.500 0 1 0-4-1l1 2"/>'
  };
  const icon = (name, fill) => `<svg class="icon${fill ? ' fill' : ''}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.heart}</svg>`;

  const color = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#4cd7f6');
  const time = s => {
    s = Math.max(0, Math.floor(s || 0));
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
  };
  const parseTime = str => {
    if (!/^(\d+:)?[0-5]?\d:[0-5]\d$/.test(str) && !/^\d{1,3}:[0-5]\d$/.test(str)) return null;
    return str.split(':').reduce((t, n) => t * 60 + Number(n), 0);
  };
  const youtubeId = input => {
    const s = String(input || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
      const host = u.hostname.replace(/^(www\.|m\.)/, '');
      let id = null;
      if (host === 'youtu.be') id = u.pathname.split('/')[1];
      else if (host === 'youtube.com' || host === 'youtube-nocookie.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(embed|shorts|live)\/([^/]+)/) || [])[2];
      return /^[\w-]{11}$/.test(id || '') ? id : null;
    } catch { return null; }
  };
  const thumbSrc = v => {
    const t = v.thumbnail_url || '';
    if (/^https:\/\/|^data:image\/(jpeg|png|webp);base64,/.test(t)) return t;
    return /^[\w-]{11}$/.test(v.youtube_id || '') ? `https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg` : '';
  };
  const thumb = v => {
    const src = thumbSrc(v);
    return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<span class="noimg">${esc(v.region || '')}</span>`;
  };

  function card(v, cat, progress) {
    const p = progress && progress.d ? Math.min(100, Math.round(progress.t / progress.d * 100)) : 0;
    const fresh = v.created_at && Date.now() - Date.parse(v.created_at) < 14 * 864e5;
    const done = !!(window.AV.study && window.AV.study.studied && window.AV.study.studied().includes(v.id));
    const tag = done ? '<span class="vtag done">Studied</span>' : fresh ? '<span class="vtag new">New</span>' : '';
    return `<a class="card" href="#/video/${encodeURIComponent(v.id)}" style="--accent:${color(cat?.accent)}">
      <span class="thumb">${thumb(v)}<span class="playover"><b>${icon('play', true)}</b></span>
      <span class="vreg">${esc(v.region)}</span>${tag}
      ${v.duration_seconds ? `<span class="dur">${time(v.duration_seconds)}</span>` : ''}
      ${p ? `<span class="bar"><i style="width:${p}%"></i></span>` : ''}</span>
      <span class="title">${esc(v.title)}</span>
      <span class="meta"><span class="badge">${esc(cat?.name || '')}</span>${v.subcategory ? `<span class="sub">${esc(v.subcategory)}</span>` : ''}</span></a>`;
  }

  // Optional: send a Like to the real YouTube video. Needs a Google OAuth client id in config.js (GOOGLE_CLIENT_ID). Nothing secret is stored here.
  const ytLike = (() => {
    let token = null, exp = 0, client = null, gis = null;
    const cid = () => (window.APP_CONFIG && window.APP_CONFIG.GOOGLE_CLIENT_ID) || '';
    const done = () => { try { return JSON.parse(localStorage.getItem('av_yt_liked') || '[]'); } catch { return []; } };
    const remember = (id, on) => { try { const l = done().filter(x => x !== id); if (on) l.push(id); localStorage.setItem('av_yt_liked', JSON.stringify(l)); } catch { /* no storage */ } };
    const load = () => (gis ||= new Promise((res, rej) => {
      if (window.google && window.google.accounts && window.google.accounts.oauth2) return res();
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = res; s.onerror = () => { gis = null; rej(new Error('load')); }; document.head.append(s);
    }));
    const getToken = () => new Promise((res, rej) => {
      if (token && Date.now() < exp) return res(token);
      if (!(window.google && window.google.accounts && window.google.accounts.oauth2)) return rej(new Error('load'));
      client = client || window.google.accounts.oauth2.initTokenClient({ client_id: cid(), scope: 'https://www.googleapis.com/auth/youtube.force-ssl', callback: () => {} });
      client.callback = r => { if (r && r.access_token) { token = r.access_token; exp = Date.now() + ((r.expires_in || 3600) - 60) * 1000; res(token); } else rej(new Error((r && r.error) || 'denied')); };
      client.error_callback = e => rej(new Error((e && e.type) || 'denied'));
      client.requestAccessToken({ prompt: done().length ? '' : 'consent' });
    });
    async function rate(ytId, on) {
      if (!cid() || !/^[\w-]{11}$/.test(ytId || '')) return null;
      if (!on && !done().includes(ytId)) return null; // we never liked it there
      try {
        const t = await getToken();
        const r = await fetch(`https://www.googleapis.com/youtube/v3/videos/rate?id=${encodeURIComponent(ytId)}&rating=${on ? 'like' : 'none'}`, { method: 'POST', headers: { Authorization: 'Bearer ' + t } });
        if (r.status === 401 || r.status === 403) { token = null; return 'denied'; }
        if (!r.ok) return 'error';
        remember(ytId, on); return 'ok';
      } catch (e) { return /denied|access_denied|popup/.test(e.message) ? 'denied' : 'error'; }
    }
    return { rate, preload: () => { if (cid()) load().catch(() => {}); } };
  })();

  function toast(message, type = 'ok') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = message;
    document.getElementById('toasts').append(el);
    setTimeout(() => el.remove(), 4500);
  }

  Object.assign(window.AV, { ytLike, esc, icon, color, time, parseTime, youtubeId, thumb, thumbSrc, card, toast });
})();
