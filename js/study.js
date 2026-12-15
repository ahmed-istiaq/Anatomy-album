// Study tools (all stored on this device): studied marks, timestamp notes, self-test, quick search.
(function () {
  const { esc, icon, time, local, toast } = window.AV;

  const studied = () => local.get('av_studied', []);
  function setStudied(id, on) {
    const rest = studied().filter(x => x !== id);
    return local.set('av_studied', on ? [...rest, id] : rest);
  }

  // player() returns the live YouTube player, or null when there is no playable video.
  function notes(root, videoId, player) {
    const list = root.querySelector('#note-list'), form = root.querySelector('#note-form');
    const read = () => local.get('av_notes', {});
    const write = items => { const all = read(); all[videoId] = items; if (!local.set('av_notes', all)) toast('Could not save. Browser storage is blocked.', 'err'); window.dispatchEvent(new Event('av-notes')); };
    const draw = () => {
      const items = read()[videoId] || [];
      list.innerHTML = items.map((n, i) => `<li>${n.t === null ? '' : `<button class="stamp" data-seek="${Number(n.t)}">${time(n.t)}</button>`}<span>${esc(n.text)}</span><button class="x" data-remove="${i}" aria-label="Delete note">${icon('trash')}</button></li>`).join('') || '<li class="none">No notes yet. A note saves the moment in the video where you wrote it.</li>';
    };
    form.onsubmit = e => {
      e.preventDefault();
      const input = form.elements.note, text = input.value.trim();
      if (!text) return;
      const p = player();
      const items = [...(read()[videoId] || []), { t: p ? Math.floor(p.getCurrentTime() || 0) : null, text }];
      items.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      write(items);
      input.value = '';
      draw();
    };
    list.onclick = e => {
      const seek = e.target.closest('[data-seek]'), remove = e.target.closest('[data-remove]');
      if (seek) { const p = player(); if (p) { p.seekTo(Number(seek.dataset.seek), true); p.playVideo(); } else toast('The video is not ready yet.', 'err'); }
      if (remove) { write((read()[videoId] || []).filter((_, i) => i !== Number(remove.dataset.remove))); draw(); }
    };
    draw();
  }

  function selfTest(root, structures) {
    const list = root.querySelector('#structures'), toggle = root.querySelector('#selftest');
    if (!list) return;
    let testing = false;
    const draw = () => {
      list.innerHTML = structures.map((s, i) => (testing ? `<li><button class="hidden-term" data-i="${i}">Structure ${i + 1}: tap to reveal</button></li>` : `<li>${esc(s)}</li>`)).join('');
      toggle.setAttribute('aria-pressed', testing);
      toggle.textContent = testing ? 'Show all' : 'Test myself';
    };
    toggle.onclick = () => { testing = !testing; draw(); };
    list.onclick = e => { const b = e.target.closest('[data-i]'); if (b) b.parentElement.textContent = structures[b.dataset.i]; };
    draw();
  }

  // Quick search, opened with Ctrl/Cmd+K or "/".
  let dialog;
  function palette(items) {
    if (dialog) return dialog.close();
    const all = items();
    let shown = [], index = 0;
    dialog = document.createElement('dialog');
    dialog.className = 'palette';
    dialog.innerHTML = `<input type="search" placeholder="Jump to a video, region or page" aria-label="Quick search"><ul></ul><p>↑ ↓ to move, Enter to open, Esc to close</p>`;
    document.body.append(dialog);
    const input = dialog.querySelector('input'), ul = dialog.querySelector('ul');
    const draw = () => {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      shown = all.filter(x => words.every(w => x.text.toLowerCase().includes(w))).slice(0, 8);
      index = Math.min(index, Math.max(0, shown.length - 1));
      ul.innerHTML = shown.map((x, i) => `<li><a href="${esc(x.href)}" class="${i === index ? 'on' : ''}"><span>${esc(x.label)}</span><small>${esc(x.kind)}</small></a></li>`).join('') || '<li class="none">No matches.</li>';
    };
    input.oninput = () => { index = 0; draw(); };
    input.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); index = (index + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % (shown.length || 1); draw(); }
      if (e.key === 'Enter' && shown[index]) { e.preventDefault(); location.hash = shown[index].href; dialog.close(); }
    };
    dialog.onclick = e => { if (e.target === dialog || e.target.closest('a')) dialog.close(); };
    const mine = dialog;
    mine.addEventListener('close', () => { mine.remove(); if (dialog === mine) dialog = null; });
    dialog.showModal();
    draw();
  }

  window.AV.study = { studied, setStudied, notes, selfTest, palette };
})();
