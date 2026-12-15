// Flashcards shown under the video player: picture on the front, description on the back.
(function () {
  const { esc, local, icon } = window.AV;
  const safeSrc = s => (/^https:\/\/|^data:image\/(jpeg|png|webp);base64,/.test(s || '') ? s : '');
  const clean = cards => (Array.isArray(cards) ? cards : [])
    .map(c => ({ image: safeSrc(c && c.image), title: String((c && c.title) || ''), text: String((c && c.text) || '') }))
    .filter(c => c.text && (c.image || c.title));

  function flashcards(host, video) {
    const cards = clean(video.cards);
    if (!cards.length) { host.hidden = true; return () => {}; }
    const key = 'av_cards';
    const known = () => (local.get(key, {})[video.id] || []);
    const setKnown = list => { const all = local.get(key, {}); all[video.id] = list; local.set(key, all); };
    let order = cards.map((_, i) => i), pos = 0, flipped = false;
    host.hidden = false;
    host.innerHTML = `<div class="fc-head"><div><h2>Flashcards</h2><small class="fc-count" aria-live="polite"></small></div>
        <div class="row"><button class="pill" data-a="shuffle" type="button">Shuffle</button><button class="pill" data-a="reset" type="button">Reset progress</button></div></div>
      <div class="fc-stage"><div class="fc" tabindex="0" role="button" aria-label="Flip card"><div class="fc-in">
        <div class="fc-face fc-front"></div><div class="fc-face fc-back"></div></div></div></div>
      <div class="fc-rate" hidden><button class="btn ghost" data-a="again" type="button">Review again</button><button class="btn" data-a="got" type="button">${icon('check')} Got it</button></div>
      <div class="fc-nav"><button class="round" data-a="prev" type="button" aria-label="Previous card">${icon('back')}</button>
        <button class="btn ghost" data-a="flip" type="button">Flip card</button><button class="round" data-a="next" type="button" aria-label="Next card">${icon('arrow')}</button></div>
      <div class="fc-dots" role="presentation"></div>`;
    const q = s => host.querySelector(s), fc = q('.fc'), front = q('.fc-front'), back = q('.fc-back'), rate = q('.fc-rate'), dots = q('.fc-dots');

    function draw(animate) {
      const c = cards[order[pos]], done = known();
      if (!animate) fc.classList.add('noanim');
      flipped = false; fc.classList.remove('flipped'); rate.hidden = true;
      front.innerHTML = (c.image ? `<img src="${esc(c.image)}" alt="${esc(c.title || 'Flashcard picture')}" draggable="false">` : '')
        + (c.title ? `<p class="fc-title ${c.image ? 'over' : 'big'}">${esc(c.title)}</p>` : '') + '<span class="fc-tip">Tap to flip</span>';
      back.innerHTML = (c.image ? `<img class="bg" src="${esc(c.image)}" alt="" draggable="false">` : '')
        + `<div class="fc-text">${c.title ? `<b>${esc(c.title)}</b>` : ''}<p>${esc(c.text)}</p></div>`;
      q('.fc-count').textContent = `Card ${pos + 1} of ${cards.length}. ${done.length} marked as known`;
      dots.innerHTML = order.map((n, i) => `<i class="${i === pos ? 'on' : ''} ${done.includes(n) ? 'got' : ''}"></i>`).join('');
      if (!animate) { void fc.offsetWidth; fc.classList.remove('noanim'); }
      else { fc.classList.remove('enter'); void fc.offsetWidth; fc.classList.add('enter'); }
    }
    const flip = () => { flipped = !flipped; fc.classList.toggle('flipped', flipped); rate.hidden = !flipped; };
    const go = d => { pos = (pos + d + cards.length) % cards.length; draw(true); };
    const mark = got => {
      const n = order[pos], list = known().filter(x => x !== n);
      setKnown(got ? [...list, n] : list);
      if (pos < cards.length - 1) go(1); else draw(true);
    };
    host.onclick = e => {
      if (swiped) { swiped = false; return; }
      const b = e.target.closest('button[data-a]');
      if (b) {
        const a = b.dataset.a;
        if (a === 'prev') go(-1); else if (a === 'next') go(1); else if (a === 'flip') flip();
        else if (a === 'got') mark(true); else if (a === 'again') mark(false);
        else if (a === 'reset') { setKnown([]); draw(false); }
        else if (a === 'shuffle') { order = order.map(n => [Math.random(), n]).sort((x, y) => x[0] - y[0]).map(x => x[1]); pos = 0; draw(true); }
        return;
      }
      if (e.target.closest('.fc')) flip();
    };
    // Keys stay inside the deck so the video shortcuts (space, arrows) do not fire.
    host.onkeydown = e => {
      if (e.target.closest('input,textarea,select')) return;
      const k = e.key;
      if (k === 'Enter' || (k === ' ' && e.target === fc)) { e.preventDefault(); flip(); }
      else if (k === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); go(-1); }
      e.stopPropagation();
    };
    // Swipe sideways on touch screens to change card.
    let sx = 0, sy = 0, swiped = false;
    const stage = q('.fc-stage');
    stage.onpointerdown = e => { sx = e.clientX; sy = e.clientY; };
    stage.onpointerup = e => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (e.pointerType !== 'mouse' && Math.abs(dx) > 50 && Math.abs(dy) < 45) { swiped = true; go(dx < 0 ? 1 : -1); setTimeout(() => { swiped = false; }, 350); }
    };
    draw(false);
    return () => { host.onclick = host.onkeydown = null; };
  }
  window.AV.flashcards = flashcards;
  window.AV.cleanCards = clean;
})();
