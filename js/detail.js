// "Detailed model" mode: Human Atlas (MIT) in a lazily created, sandboxed iframe.
// Nothing from human-atlas/ is requested until the user clicks "Detailed model".
// Switching back to Basic removes the iframe, so only one 3D scene uses the GPU at a time.
(function () {
  const BASE = 'human-atlas/';            // built by scripts/build-human-atlas.sh
  const MB = n => (n / 1048576).toFixed(n >= 10485760 ? 0 : 1);

  const looksHeavy = () => {
    const c = navigator.connection || {};
    return matchMedia('(max-width: 640px)').matches
      || (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || !!c.saveData;
  };

  function bind(root) {
    const sw = root.querySelector('.mode-switch'), stage = root.querySelector('.stage');
    if (!sw || !stage) return;
    const credit = root.querySelector('.credit-detail');
    const host = document.createElement('div');
    host.className = 'detail-host'; host.hidden = true;
    host.innerHTML = '<div class="dh-body"></div><div class="dh-state" role="status" aria-live="polite"></div>';
    stage.append(host);
    host.addEventListener('click', e => e.stopPropagation());   // phones: don't open the Basic full-screen view
    const body = host.querySelector('.dh-body'), state = host.querySelector('.dh-state');
    const buttons = [...sw.querySelectorAll('[data-mode]')];

    let mode = 'basic', frame = null, timer = 0, run = 0;

    const card = html => { state.hidden = false; state.innerHTML = `<div class="dh-card">${html}</div>`; };
    const clear = () => { state.hidden = true; state.innerHTML = ''; };

    function destroy() {
      run++; clearInterval(timer); timer = 0;
      if (frame) { frame.src = 'about:blank'; frame.remove(); frame = null; }   // stops downloads and frees the WebGL context
      body.textContent = ''; clear();
    }

    function setMode(next) {
      mode = next;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === next)));
      host.hidden = next !== 'detail';
      sw.dataset.mode = next;
      if (credit) credit.hidden = next !== 'detail';
      if (next === 'basic') { destroy(); window.dispatchEvent(new Event('resize')); }
    }

    const back = () => setMode('basic');

    function warn() {
      card(`<h3>This is a heavy model</h3>
        <p>The detailed model is about 33 MB and needs a lot of memory. It can be slow or may crash on phones and older devices. Wi-Fi and a desktop or laptop work best.</p>
        <div class="dh-actions"><button type="button" class="btn" data-go>Load anyway</button><button type="button" class="btn ghost" data-back>Cancel</button></div>`);
      state.querySelector('[data-go]').onclick = load;
      state.querySelector('[data-back]').onclick = back;
    }

    function fail(message) {
      destroy();
      card(`<h3>Could not load the detailed model</h3><p>${message}</p>
        <div class="dh-actions"><button type="button" class="btn" data-back>Back to basic model</button><button type="button" class="btn ghost" data-retry>Try again</button></div>`);
      state.querySelector('[data-back]').onclick = back;
      state.querySelector('[data-retry]').onclick = () => { destroy(); looksHeavy() ? warn() : load(); };
    }

    function progress(pct, text) {
      card(`<h3>Loading detailed model</h3>
        <div class="dh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
        <p class="dh-meta">${text}</p>
        <div class="dh-actions"><button type="button" class="btn ghost" data-back>Back to basic model</button></div>`);
      state.querySelector('[data-back]').onclick = back;
    }

    async function load() {
      const mine = ++run;
      progress(0, 'Starting…');
      let total = 0;
      try {
        const r = await fetch(BASE + 'models/atlas.json');
        if (!r.ok) throw new Error('missing');
        const atlas = await r.json();
        total = atlas.chunks.reduce((n, c) => n + (c.gzipBytes || c.bytes || 0), 0);
      } catch {
        if (mine === run) fail('The detailed model files are not on this site yet, or your connection dropped. Check your internet and try again.');
        return;
      }
      if (mine !== run || mode !== 'detail') return;

      frame = document.createElement('iframe');
      frame.className = 'dh-frame';
      frame.title = 'Human Atlas: detailed 3D anatomy model';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
      frame.setAttribute('allow', 'fullscreen');
      frame.setAttribute('allowfullscreen', '');
      frame.referrerPolicy = 'no-referrer';
      frame.src = BASE + 'index.html';
      body.append(frame);

      // The iframe is same-origin, so its own resource timings tell us how much of the model has arrived.
      let lastBytes = -1, lastChange = Date.now(), doneAt = 0;
      timer = setInterval(() => {
        if (!host.isConnected) { destroy(); return; }   // page changed while loading
        if (mine !== run || !frame) return;
        let got = 0;
        try {
          for (const e of frame.contentWindow.performance.getEntriesByType('resource')) {
            if (/\/models\/body-\d+\.bin/.test(e.name)) got += e.encodedBodySize || e.decodedBodySize || 0;
          }
        } catch { /* frame still navigating */ }
        const pct = total ? Math.min(100, got / total * 100) : 0;
        if (got !== lastBytes) { lastBytes = got; lastChange = Date.now(); }
        if (pct >= 99.5) {
          if (!doneAt) doneAt = Date.now();
          if (Date.now() - doneAt > 700) { clearInterval(timer); timer = 0; clear(); }
          else progress(100, 'Preparing the 3D scene…');
          return;
        }
        progress(pct, `${MB(got)} MB of ${MB(total)} MB`);
        if (Date.now() - lastChange > 60000) fail('The download stalled. Check your connection and try again.');
      }, 400);
    }

    buttons.forEach(b => b.addEventListener('click', () => {
      const next = b.dataset.mode;
      if (next === mode) return;
      setMode(next);
      if (next === 'detail') (looksHeavy() ? warn : load)();
    }));
  }

  window.AV.detail = { bind };
})();
