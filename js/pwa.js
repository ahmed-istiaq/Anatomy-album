// Install button for the PWA. Android/Chrome: real install prompt. iPhone/Safari: short how-to.
(function () {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;   // already installed
  let deferred = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  let dismissed = false;   // only affects the bottom bar; the Install button in the menu stays
  try { dismissed = Date.now() < (+localStorage.getItem('av_pwa_hide') || 0); } catch (e) {}
  const state = v => { document.documentElement.dataset.pwa = v; if (!v) delete document.documentElement.dataset.pwa; };

  const style = document.createElement('style');
  style.textContent = '.pwa-bar{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;display:flex;gap:10px;align-items:center;max-width:460px;margin:0 auto;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--text);box-shadow:0 8px 30px rgba(0,0,0,.35);font:500 13.5px/1.4 var(--body,system-ui)}'
    + '.pwa-bar img{width:36px;height:36px;border-radius:8px}.pwa-bar span{flex:1}'
    + '.pwa-bar button{border:0;border-radius:99px;padding:7px 14px;font:600 13px var(--body,system-ui);cursor:pointer}'
    + '.pwa-bar .go{background:var(--cyan);color:var(--on-cyan)}.pwa-bar .x{background:none;color:var(--muted);padding:7px 8px}';
  document.head.appendChild(style);

  function hide(days) {
    const bar = document.getElementById('pwa-bar'); if (bar) bar.remove();
    try { localStorage.setItem('av_pwa_hide', String(Date.now() + days * 864e5)); } catch (e) {}
  }
  function show(text, action, label, force) {
    if (document.getElementById('pwa-bar')) { if (!force) return; document.getElementById('pwa-bar').remove(); }
    const bar = document.createElement('div'); bar.id = 'pwa-bar'; bar.className = 'pwa-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Install app');
    bar.innerHTML = '<img src="img/icon-192.png" alt=""><span></span>' + (action ? '<button class="go" type="button"></button>' : '') + '<button class="x" type="button" aria-label="Dismiss">Not now</button>';
    bar.querySelector('span').textContent = text;
    if (action) { const g = bar.querySelector('.go'); g.textContent = label; g.onclick = action; }
    bar.querySelector('.x').onclick = () => hide(14);
    document.body.appendChild(bar);
  }

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e; state('ready');
    if (!dismissed) setTimeout(() => { if (deferred) show('Install Anatomy Vault as an app', install, 'Install'); }, 4000);
  });
  async function install() {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (_) {}
    deferred = null; state(''); hide(60);
  }
  addEventListener('appinstalled', () => { deferred = null; state(''); hide(365); });

  // Install buttons in the header and menu: <... data-install>
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-install]'); if (!b) return;
    e.preventDefault();
    if (deferred) install();
    else if (isIOS) show('Tap the Share button, then "Add to Home Screen" to install.', null, '', true);
  });

  if (isIOS) { state('ios'); if (!dismissed) setTimeout(() => show('iPhone: tap Share, then "Add to Home Screen" to install.'), 6000); }
})();
