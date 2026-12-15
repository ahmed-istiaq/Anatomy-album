// Photo cards under the video player: a grid of pictures with a description under each. Tap a card to flip it.
(function () {
  const { esc } = window.AV;
  const safeSrc = s => (/^https:\/\/|^data:image\/(jpeg|png|webp);base64,/.test(s || '') ? s : '');
  const clean = cards => (Array.isArray(cards) ? cards : [])
    .map(c => ({ image: safeSrc(c && c.image), title: String((c && c.title) || ''), text: String((c && c.text) || ''), reveal: c && c.reveal === 'flip' ? 'flip' : 'below' }))
    .filter(c => c.image || c.title || c.text);
  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function flashcards(host, video) {
    const cards = clean(video.cards);
    if (!cards.length) { host.hidden = true; return () => {}; }
    host.hidden = false;
    const front = c => `${c.image ? `<div class="pc-img"><img src="${esc(c.image)}" alt="${esc(c.title || c.text.slice(0, 80) || 'Card picture')}" draggable="false" loading="lazy">${c.reveal === 'flip' ? '<span class="pc-tip">Tap to flip</span>' : ''}</div>` : ''}
      ${c.reveal === 'flip' && !c.image ? `<div class="pc-cap"><b>${esc(c.title || 'Tap to reveal')}</b><span class="pc-more">Tap to flip</span></div>` : ''}
      ${c.reveal === 'flip' ? '' : `<div class="pc-cap">${c.title ? `<b>${esc(c.title)}</b>` : ''}${c.text ? `<p>${esc(c.text)}</p>` : ''}<span class="pc-more">Tap to flip</span></div>`}`;
    const back = c => `${c.image ? `<img class="pc-bg" src="${esc(c.image)}" alt="" draggable="false">` : ''}<div class="pc-back">${c.title ? `<b>${esc(c.title)}</b>` : ''}<p>${esc(c.text || 'No description added.')}</p><span class="pc-more">Tap to flip back</span></div>`;
    host.innerHTML = `<div class="fc-head"><div><h2>Photo cards</h2><small>${cards.length} card${cards.length === 1 ? '' : 's'}. Tap a card to flip it.</small></div>
      <button class="pill" type="button" data-all>Flip all</button></div>
      <div class="pc-grid">${cards.map((c, i) => `<div class="pc" role="button" tabindex="0" data-i="${i}" aria-label="Flip card ${i + 1}">${front(c)}</div>`).join('')}</div>`;

    const state = cards.map(() => false), busy = new WeakSet();
    function show(el, i, side) {
      const c = cards[i];
      state[i] = side;
      if (side) { el.style.height = el.offsetHeight + 'px'; el.classList.add('is-back'); el.innerHTML = back(c); }
      else { el.classList.remove('is-back'); el.style.height = ''; el.innerHTML = front(c); }
      el.setAttribute('aria-pressed', String(side));
    }
    // Turn the card edge-on, swap the content, then turn it back. Text is never drawn mirrored.
    function flip(el, side) {
      const i = +el.dataset.i;
      if (state[i] === side || busy.has(el)) return;
      if (reduce() || !el.animate) return show(el, i, side);
      busy.add(el);
      el.animate([{ transform: 'perspective(900px) rotateY(0deg)' }, { transform: 'perspective(900px) rotateY(90deg)' }], { duration: 180, easing: 'ease-in' }).finished
        .then(() => {
          show(el, i, side);
          return el.animate([{ transform: 'perspective(900px) rotateY(-90deg)' }, { transform: 'perspective(900px) rotateY(0deg)' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.2)' }).finished;
        }).catch(() => show(el, i, side)).finally(() => busy.delete(el));
    }
    host.onclick = e => {
      if (e.target.closest('[data-all]')) {
        const every = state.every(Boolean);
        host.querySelectorAll('.pc').forEach((el, n) => setTimeout(() => flip(el, !every), n * 40));
        e.target.closest('[data-all]').textContent = every ? 'Flip all' : 'Flip all back';
        return;
      }
      const el = e.target.closest('.pc');
      if (el) flip(el, !state[+el.dataset.i]);
    };
    // Keys stay inside the deck so the video shortcuts (space, arrows) do not fire.
    host.onkeydown = e => {
      const el = e.target.closest('.pc');
      if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(el, !state[+el.dataset.i]); }
      e.stopPropagation();
    };
    return () => { host.onclick = host.onkeydown = null; };
  }
  window.AV.flashcards = flashcards;
  window.AV.cleanCards = clean;
})();
