// "Detailed model" switch: Human Atlas data (MIT code, BodyParts3D CC BY 4.0) drawn inside our own 3D viewer.
// Nothing from human-atlas/ is requested until the user clicks "Detailed model".
// This file only handles the switch, the heavy-device warning and the loading screen; atlas3d.js does the drawing.
(function () {
  const MB = n => (n / 1048576).toFixed(n >= 10485760 ? 0 : 1);

  const looksHeavy = () => {
    const c = navigator.connection || {};
    return matchMedia('(max-width: 640px)').matches
      || (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || !!c.saveData;
  };

  // api: { viewer(): Promise<viewer>, apply('basic'|'detail'), free() }
  function bind(root, api) {
    const sw = root.querySelector('.mode-switch'), stage = root.querySelector('.stage');
    if (!sw || !stage) return;
    const credit = root.querySelector('.credit-detail');
    const state = document.createElement('div');
    state.className = 'dh-state'; state.hidden = true;
    state.setAttribute('role', 'status'); state.setAttribute('aria-live', 'polite');
    stage.append(state);
    state.addEventListener('click', e => e.stopPropagation());   // phones: don't open the full-screen view
    const buttons = [...sw.querySelectorAll('button[data-mode]')];

    let mode = 'basic', run = 0, ctl = null, watch = 0;

    const card = html => { state.hidden = false; state.innerHTML = `<div class="dh-card">${html}</div>`; };
    const clear = () => { state.hidden = true; state.innerHTML = ''; };

    function stop() { run++; clearInterval(watch); watch = 0; if (ctl) ctl.abort(); ctl = null; clear(); }

    function setMode(next) {
      mode = next;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === next)));
      sw.dataset.mode = next;
      if (credit) credit.hidden = next !== 'detail';
      if (next === 'basic') {
        stop();
        api.apply('basic');
        if (looksHeavy()) api.free();      // small devices give the memory back; the files stay in the device cache
      }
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
      stop();
      try { window.AV.local.set('av_model', 'basic'); } catch (e) {}   // do not auto-start a model that just failed
      card(`<h3>Could not load the detailed model</h3><p>${message}</p>
        <div class="dh-actions"><button type="button" class="btn" data-back>Back to basic model</button><button type="button" class="btn ghost" data-retry>Try again</button></div>`);
      state.querySelector('[data-back]').onclick = back;
      state.querySelector('[data-retry]').onclick = () => load();
    }

    // Draws the card once, then only updates the bar and the numbers.
    function progress(pct, text) {
      let bar = state.querySelector('.dh-bar');
      if (!bar) {
        card(`<h3>Loading detailed model</h3>
          <div class="dh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
          <p class="dh-meta"></p>
          <div class="dh-actions"><button type="button" class="btn ghost" data-back>Back to basic model</button></div>`);
        state.querySelector('[data-back]').onclick = back;
        bar = state.querySelector('.dh-bar');
      }
      bar.setAttribute('aria-valuenow', Math.round(pct));
      bar.firstElementChild.style.width = pct + '%';
      state.querySelector('.dh-meta').textContent = text;
    }

    async function load() {
      stop();
      const mine = run;
      ctl = new AbortController();
      progress(0, 'Starting…');
      let last = Date.now();
      watch = setInterval(() => { if (Date.now() - last > 60000) fail('The download stalled. Check your connection and try again.'); }, 2000);
      let lastPaint = 0;
      try {
        const v = await api.viewer();
        if (mine !== run) return;
        await v.loadDetail({
          signal: ctl.signal,
          onProgress: (got, total) => {
            last = Date.now();
            const now = performance.now();
            if (mine === run && (now - lastPaint > 120 || got >= total)) { lastPaint = now; progress(Math.min(100, got / total * 100), `${MB(got)} MB of ${MB(total)} MB`); }
          },
          onStage: text => { last = Date.now(); if (mine === run) progress(100, text); }
        });
        if (mine !== run || mode !== 'detail') return;
        clearInterval(watch); watch = 0; ctl = null;
        clear();
        api.apply('detail');
      } catch (e) {
        if (mine !== run || (e && e.name === 'AbortError')) return;
        console.error(e);
        fail(/HTTP 404/.test(e && e.message) ? 'The detailed model files are not on this site yet.' : 'The detailed model could not be loaded. Check your internet and try again.');
      }
    }

    buttons.forEach(b => b.addEventListener('click', () => {
      const next = b.dataset.mode;
      if (next === mode) return;
      try { window.AV.local.set('av_model', next); } catch (e) {}
      setMode(next);
      if (next === 'detail') load();
    }));
  }

  window.AV.detail = { bind };
})();
