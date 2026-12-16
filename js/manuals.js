// Manuals: PDF guides listed from manuals/manuals.json and read page by page inside the site.
(function () {
  const { esc, local, icon } = window.AV;
  const KEY = 'av_manual';
  let cache;
  const load = async () => {
    if (cache) return cache;
    const res = await fetch('manuals/manuals.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not load the manuals list.');
    cache = await res.json();
    return cache;
  };
  const pageUrl = (m, n) => `${m.folder}/p${String(n).padStart(2, '0')}.webp`;
  const lastPage = id => (local.get(KEY, {})[id] || 1);
  const savePage = (id, n) => { const all = local.get(KEY, {}); all[id] = n; local.set(KEY, all); };

  async function list(app) {
    const items = await load();
    app.innerHTML = `<section class="man-head"><h1>Manuals</h1><p class="hint">Read the guides here or download the PDF to keep offline.</p></section>
      <div class="man-grid">${items.map(m => {
        const at = lastPage(m.id);
        return `<article class="man-card"><a class="man-cover" href="#/manual/${esc(m.id)}" aria-label="Read ${esc(m.title)}"><img src="${esc(m.cover)}" alt="" loading="lazy"><span class="man-pages">${m.pages} pages</span></a>
        <div class="man-body"><h2><a href="#/manual/${esc(m.id)}">${esc(m.title)}</a></h2><small>${esc(m.subtitle || '')}</small><p>${esc(m.description || '')}</p>
        <div class="chips">${(m.topics || []).map(t => `<span class="man-chip">${esc(t)}</span>`).join('')}</div>
        <div class="row"><a class="btn" href="#/manual/${esc(m.id)}">${icon('play', true)} ${at > 1 ? `Continue from page ${at}` : 'Read online'}</a><a class="btn ghost" href="${esc(m.pdf)}" download>${icon('download')} Download PDF</a></div>
        ${m.credit ? `<p class="fine">${esc(m.credit)}</p>` : ''}</div></article>`;
      }).join('')}</div>`;
  }

  async function read(app, id, start) {
    const items = await load(), m = items.find(x => x.id === id);
    if (!m) { app.innerHTML = '<p class="empty">Manual not found. <a href="#/manuals">See all manuals</a></p>'; return () => {}; }
    document.title = m.title + ' · Anatomy Vault';
    let current = Math.min(start > 0 ? start : lastPage(m.id), m.pages);
    const nums = Array.from({ length: m.pages }, (_, i) => i + 1);
    app.innerHTML = `<div class="man-bar"><a class="round" href="#/manuals" aria-label="Back to manuals">${icon('back')}</a>
        <div class="man-title"><b>${esc(m.title)}</b><small id="man-at">Page ${current} of ${m.pages}</small></div>
        <select id="man-jump" aria-label="Jump to page">${nums.map(n => `<option value="${n}" ${n === current ? 'selected' : ''}>Page ${n}</option>`).join('')}</select>
        <a class="btn ghost man-dl" href="${esc(m.pdf)}" download>${icon('download')}<span>PDF</span></a></div>
      <div class="man-pagelist">${nums.map(n => `<figure class="man-page" id="mp${n}" data-n="${n}"><img src="${esc(pageUrl(m, n))}" alt="${esc(m.title)}, page ${n}" ${n <= current + 1 ? '' : 'loading="lazy"'} decoding="async"></figure>`).join('')}</div>
      <p class="hint man-tip">Tip: pinch to zoom on a page. ${esc(m.credit || '')}</p>`;
    const at = app.querySelector('#man-at'), jump = app.querySelector('#man-jump');
    const show = n => { current = n; at.textContent = `Page ${n} of ${m.pages}`; jump.value = String(n); savePage(m.id, n); };
    const go = n => { n = Math.max(1, Math.min(m.pages, n)); app.querySelector('#mp' + n).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    jump.onchange = () => go(+jump.value);
    const io = new IntersectionObserver(es => {
      const best = es.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (best) show(+best.target.dataset.n);
    }, { rootMargin: '-35% 0px -35% 0px', threshold: [0, .1, .5] });
    app.querySelectorAll('.man-page').forEach(f => io.observe(f));
    if (current > 1) requestAnimationFrame(() => app.querySelector('#mp' + current).scrollIntoView({ block: 'start' }));
    const key = e => {
      if (e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') go(current + 1);
      else if (e.key === 'ArrowLeft') go(current - 1);
    };
    document.addEventListener('keydown', key);
    return () => { io.disconnect(); document.removeEventListener('keydown', key); };
  }

  // Homepage feature: a fan of real pages. Tap a page to open the guide at that page.
  async function feature(host) {
    let items;
    try { items = await load(); } catch { return; }
    const m = items[0];
    if (!m || !(m.highlights || []).length) return;
    const hs = m.highlights.slice(0, 5), mid = (hs.length - 1) / 2;
    host.hidden = false;
    host.innerHTML = `<div class="field-copy"><h2>${esc(m.headline || m.title)}</h2><p>${esc(m.description)}</p>
        <div class="row"><a class="btn" href="#/manual/${esc(m.id)}">${icon('play', true)} Open the guide</a><a class="btn ghost" href="${esc(m.pdf)}" download>${icon('download')} PDF</a></div>
        <small>${esc(m.title)}, ${m.pages} pages. ${esc(m.credit || '')}</small></div>
      <div class="fan" aria-label="Pages from ${esc(m.title)}">${hs.map((h, i) => `<a class="fan-page" style="--i:${(i - mid).toFixed(2)};--z:${i}" href="#/manual/${esc(m.id)}?page=${h.page}" aria-label="${esc(h.label)}, page ${h.page}">
        <img src="${esc(pageUrl(m, h.page))}" alt="" loading="lazy" draggable="false"><span>${esc(h.label)}</span></a>`).join('')}</div>`;
    const fan = host.querySelector('.fan');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { fan.classList.add('open'); io.disconnect(); } }, { threshold: .35 });
      io.observe(fan);
    } else fan.classList.add('open');
  }

  window.AV.manuals = { list, read, feature };
})();
