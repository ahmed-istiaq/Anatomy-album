// New-video alerts (Web Push). Turned on by the member; the server part is the Supabase Edge Function "notify-new-video".
// Needs VAPID_PUBLIC_KEY in config.js. Without it, nothing here is shown.
(function () {
  const KEY = (window.APP_CONFIG && window.APP_CONFIG.VAPID_PUBLIC_KEY) || '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const capable = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bytes = b64 => { const p = '='.repeat((4 - b64.length % 4) % 4), r = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const store = () => window.AV && window.AV.store;
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* no storage */ } };

  async function current() { if (!capable()) return null; const r = await navigator.serviceWorker.ready; return r.pushManager.getSubscription(); }
  // 'none' (no key or unsupported desktop browser) | 'install' (iPhone/iPad need the Home Screen app) | 'denied' | 'on' | 'off'
  async function state() {
    if (!KEY) return 'none';
    if (!capable()) return ios && !installed ? 'install' : 'none';
    if (Notification.permission === 'denied') return 'denied';
    return (await current()) ? 'on' : 'off';
  }
  async function enable() {
    if (!KEY || !capable()) throw new Error('This browser cannot show alerts.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Alerts are blocked. Allow notifications for this site in your browser settings.');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(KEY) });
    await store().savePush(sub.toJSON());
    set('av_push_sync', String(Date.now()));
  }
  async function disable() {
    const sub = await current();
    if (sub) { try { await store().removePush(sub.endpoint); } catch (_) { /* offline: the server drops it later */ } await sub.unsubscribe(); }
  }
  // Keep the server copy fresh (a device can change its subscription): at most once a day.
  async function resync() {
    try {
      if (!KEY || !capable() || Notification.permission !== 'granted' || !store()) return;
      if (Date.now() - (+get('av_push_sync', 0)) < 864e5) return;
      const sub = await current(); if (!sub) return;
      await store().savePush(sub.toJSON()); set('av_push_sync', String(Date.now()));
    } catch (_) { /* try again next visit */ }
  }

  const bell = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
  const toast = (m, t) => window.AV.toast && window.AV.toast(m, t);

  // A card on the home page that asks once.
  function cardHtml() { return ''; }
  // A bar that floats over the screen on every page until the member turns alerts on or closes it.
  let shown = false;
  async function bindCard() {
    if (shown || Date.now() < (+get('av_push_hide', 0))) return;
    const u = window.AV.auth && window.AV.auth.state && window.AV.auth.state.user; if (!u) return;
    const st = await state();
    if (st !== 'off' && st !== 'install') return;
    shown = true;
    const box = document.createElement('section'); box.className = 'push-ask'; box.id = 'push-ask'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'New video alerts');
    document.body.appendChild(box);
    const text = st === 'install'
      ? '<b>Get notified for every new video</b><span>iPhone and iPad: tap Share, Add to Home Screen, open the app, then turn alerts on in your account menu.</span>'
      : '<b>Get notified for every new video</b><span>Title and picture, the moment it is published.</span>';
    box.innerHTML = `<i>${bell}</i><div>${text}</div>${st === 'off' ? '<button type="button" class="btn" data-on>Turn on alerts</button>' : ''}<button type="button" class="push-x" aria-label="Hide for now">&times;</button>`;
        box.querySelector('.push-x').onclick = () => { set('av_push_hide', String(Date.now() + 14 * 864e5)); box.remove(); };
    const on = box.querySelector('[data-on]');
    if (on) on.onclick = async () => {
      on.disabled = true;
      try { await enable(); box.remove(); toast('Alerts are on. We will tell you about new videos.'); }
      catch (e) { toast(e.message, 'err'); on.disabled = false; }
    };
  }

  // A line in the account menu.
  async function menuItem(menu) {
    const st = await state(); if (st === 'none') return;
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.className = 'acct-push';
    const paint = s => { b.textContent = s === 'on' ? 'New video alerts: On' : s === 'denied' ? 'Alerts blocked in browser' : s === 'install' ? 'Alerts: add to Home Screen' : 'Turn on new video alerts'; b.dataset.state = s; };
    paint(st);
    b.onclick = async () => {
      const s = b.dataset.state;
      if (s === 'install') return toast('Tap Share, then Add to Home Screen. Open the app from there and turn alerts on.');
      if (s === 'denied') return toast('Allow notifications for this site in your browser settings, then try again.', 'err');
      b.disabled = true;
      try { if (s === 'on') { await disable(); toast('Alerts are off.'); } else { await enable(); toast('Alerts are on.'); } paint(await state()); }
      catch (e) { toast(e.message, 'err'); }
      b.disabled = false;
    };
    const out = menu.querySelector('[data-out]'); menu.insertBefore(b, out);
  }

  window.AV = window.AV || {};
  addEventListener('hashchange', () => bindCard());
  window.AV.push = { state, enable, disable, resync, cardHtml, bindCard, menuItem };
  addEventListener('load', () => { setTimeout(resync, 3000); setTimeout(bindCard, 2500); setTimeout(bindCard, 7000); });
})();
