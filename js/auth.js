// Sign-in gate, Google/email sign-up, profile form and the account menu.
(function () {
  const { esc } = window.AV;
  const GOOGLE = false; // set to true after Google is set up in Supabase
  const state = { user: null, profile: null, store: null, admin: false };
  const G = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-4.9 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.4 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3z"/><path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.4 9 5.4 12 5.4z"/></svg>';
  // Sign-up email rules: personal providers or college domains only, no temp mail, no Gmail "+" aliases.
  const OK_DOMAINS = ["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "yahoo.com", "ymail.com", "rocketmail.com", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "pm.me", "aol.com", "zoho.com", "gmx.com", "mail.com"];
  const TEMP_DOMAINS = ["mailinator.com", "guerrillamail.com", "guerrillamail.net", "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org", "temp-mail.io", "tempmail.net", "tempmailo.com", "throwaway.email", "trashmail.com", "yopmail.com", "yopmail.fr", "getnada.com", "nada.email", "maildrop.cc", "dispostable.com", "sharklasers.com", "grr.la", "fakeinbox.com", "mailnesia.com", "mintemail.com", "moakt.com", "emailondeck.com", "burnermail.io", "mohmal.com", "tmail.ws", "tmpmail.org", "tmpmail.net", "discard.email", "spamgok.com", "mytemp.email", "mail.tm", "inboxkitten.com", "anonbox.net", "fakemail.net", "emailfake.com", "e4ward.com", "mailcatch.com", "harakirimail.com", "tempr.email"];
  function emailProblem(email) {
    const m = String(email || '').trim().toLowerCase().match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
    if (!m) return 'Enter a valid email address.';
    const [, local, domain] = m;
    if (TEMP_DOMAINS.includes(domain)) return 'Temporary email addresses are not allowed. Use your real email.';
    if ((domain === 'gmail.com' || domain === 'googlemail.com') && local.includes('+')) return 'Remove the + part from your Gmail address.';
    const college = /\.(edu|ac)(\.[a-z]{2})?$/.test(domain) || /\.edu\.[a-z]{2}$/.test(domain);
    if (!OK_DOMAINS.includes(domain) && !college) return 'Use a Gmail, Outlook, Yahoo, iCloud or college email address.';
    return '';
  }
  const ROLES = ['Medical student', 'Doctor', 'Teacher', 'Nursing or allied health', 'Other'];
  const YEARS = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Intern', 'Postgraduate', 'Not a student'];

  function shell(inner) {
    let g = document.querySelector('.gate');
    if (!g) {
      g = document.createElement('div');
      g.className = 'gate';
      g.setAttribute('role', 'dialog');
      g.setAttribute('aria-modal', 'true');
      document.body.appendChild(g);
      document.body.classList.add('gated');
    }
    g.innerHTML = `<div class="gate-bg" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="gate-wrap"><div class="gate-brand"><span class="mark" aria-hidden="true"></span><b>Anatomy <em>Album</em></b></div><p class="gate-by">by AHMED ISTIAQ</p><a class="assoc gate-assoc" href="https://ahmed-istiaq.github.io/area139/" target="_blank" rel="noopener"><span class="assoc-dot" aria-hidden="true"></span><span>An <b>Ahmed’s MedJournal</b> project</span><span aria-hidden="true">&nearr;</span></a>${inner}</div>`;
    return g;
  }
  function close() {
    const g = document.querySelector('.gate');
    if (!g) return;
    g.classList.add('out');
    setTimeout(() => { g.remove(); document.body.classList.remove('gated'); }, 280);
  }

  function signIn(store, notice) {
    return new Promise(resolve => {
      let mode = 'start';
      try { if (localStorage.getItem('av_member')) mode = 'in'; } catch (e) {}
      const draw = () => {
        const up = mode === 'up';
        if (mode === 'start') {
          const g = shell(`
            <div class="gate-hero"><h1>Learn anatomy from real dissections</h1>
            <p>Watch dissection videos and explore a 3D body atlas. It is free.</p></div>
            <div class="gate-card g-start">
              <ul class="g-perks">
                <li><i></i>Dissection videos with flashcards</li>
                <li><i></i>3D body you can spin, isolate and study</li>
                <li><i></i>Notes on every structure</li>
              </ul>
              <button type="button" class="g-big main" data-mode="up"><b>Create a free account</b><span>I am new here</span></button>
              <button type="button" class="g-big" data-mode="in"><b>Log in</b><span>I already have an account</span></button>
            </div>
            <p class="gate-fine">Study material for learning use only.</p>`);
          g.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(); });
          return;
        }
        const g = shell(`
          <button type="button" class="g-backlink" data-mode="start"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Back</button>
          <div class="gate-hero"><h1>${up ? 'Create your free account' : 'Log in to your account'}</h1>
          <p>${up ? 'It takes about a minute. You will add a few details next.' : 'Use the email and password you signed up with.'}</p></div>
          <div class="gate-card">
            ${GOOGLE ? `<button type="button" class="g-google" data-google>${G}<span>Continue with Google</span></button><div class="g-or"><span>or use email</span></div>` : ''}
            <form class="g-form" novalidate>
              ${up ? '<label class="g-f"><span>Your full name</span><input name="name" autocomplete="name" required></label>' : ''}
              <label class="g-f"><span>${up ? 'Your email' : 'Email'}</span><input name="email" type="email" autocomplete="email" inputmode="email" required></label>
              <label class="g-f"><span>${up ? 'Create a password (6 or more characters)' : 'Password'}</span><input name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required></label>
              <p class="g-msg" role="status" aria-live="polite">${esc(notice || '')}</p>
              <button class="g-submit" type="submit">${up ? 'Create account' : 'Log in'}</button>
              ${up ? '' : '<button type="button" class="g-link" data-reset>Forgot password?</button>'}
            </form>
            <p class="g-swap">${up ? 'Already have an account?' : 'New here?'} <button type="button" data-mode="${up ? 'in' : 'up'}">${up ? 'Log in' : 'Create a free account'}</button></p>
          </div>`);
        notice = '';
        const msg = g.querySelector('.g-msg');
        const say = (t, bad) => { msg.textContent = t; msg.dataset.bad = bad ? '1' : ''; };
        g.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(); });
        const gb = g.querySelector('[data-google]');
        if (gb) gb.onclick = async e => {
          const b = e.currentTarget; b.disabled = true; b.classList.add('busy');
          try { await store.signInGoogle(); }
          catch (err) { b.disabled = false; b.classList.remove('busy'); say(err.message, true); }
        };
        const reset = g.querySelector('[data-reset]');
        if (reset) reset.onclick = async () => {
          const email = g.querySelector('[name=email]').value.trim();
          if (!email) return say('Enter your email first, then tap Forgot password.', true);
          try { await store.resetPassword(email); say('Check your inbox for a reset link.'); } catch (err) { say(err.message, true); }
        };
        g.querySelector('form').onsubmit = async e => {
          e.preventDefault();
          const f = e.currentTarget, v = Object.fromEntries(new FormData(f));
          const btn = f.querySelector('.g-submit');
          if (!v.email || !v.password) return say('Enter your email and password.', true);
          if (up) { const bad = emailProblem(v.email); if (bad) return say(bad, true); }
          if (up && v.password.length < 6) return say('Use at least 6 characters for the password.', true);
          btn.disabled = true; btn.classList.add('busy'); say('');
          try {
            if (up) {
              const r = await store.emailSignUp(v.email.trim(), v.password, (v.name || '').trim());
              if (r.needsConfirm) { btn.disabled = false; btn.classList.remove('busy'); mode = 'in'; notice = 'Almost done. Confirm your email from the link we sent, then log in.'; return draw(); }
            } else await store.emailSignIn(v.email.trim(), v.password);
            try { localStorage.setItem('av_member', '1'); } catch (e) {}
            resolve();
          } catch (err) {
            btn.disabled = false; btn.classList.remove('busy');
            say(/invalid login/i.test(err.message) ? 'Email or password is wrong.' : /database error/i.test(err.message) ? 'This email address is not allowed. Use Gmail, Outlook, Yahoo, iCloud or a college email.' : err.message, true);
          }
        };
      };
      draw();
    });
  }

  // Crop to a centred square and shrink, so uploads stay small.
  function squareJpeg(file, size) {
    return new Promise((ok, no) => {
      if (!/^image\//.test(file.type)) return no(new Error('Choose an image file.'));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = size;
        const side = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? ok(b) : no(new Error('Could not read that picture.')), 'image/jpeg', .86);
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Could not read that picture. Try a JPG or PNG.')); };
      img.src = url;
    });
  }

  function profileForm(store, user, existing) {
    return new Promise(resolve => {
      const p = Object.assign({ full_name: user.name || '', role: '', institution: '', study_year: '', country: '' }, existing || {});
      if (!p.avatar_url) p.avatar_url = user.avatar || '';
      if (!p.full_name) p.full_name = user.name || '';
      let step = 0;
      const locked = !!(existing && existing.completed) && !state.admin; // after sign-up only year and picture can change
      const steps = locked ? ['Profile'] : ['About you', 'Study'];
      const last = steps.length - 1;
      const draw = () => {
        const fixed = (label, v) => `<div class="g-fixed"><span>${label}</span><b>${esc(v || '-')}</b></div>`;
        const yearSel = `<label class="g-f"><span>Year</span><select name="study_year"><option value="">Select year</option>${YEARS.map(y => `<option${p.study_year === y ? ' selected' : ''}>${y}</option>`).join('')}</select></label>`;
        const body = locked ? `${fixed('Name', p.full_name)}${fixed('I am a', p.role)}${fixed('College or institution', p.institution)}${fixed('Country', p.country)}${yearSel}<p class="g-note">Your name, role, college and country are locked after sign-up. You can change your year and picture.</p>` : [
          `<label class="g-f"><span>Full name</span><input name="full_name" value="${esc(p.full_name)}" autocomplete="name" required></label>
           <div class="g-f"><span>I am a</span><div class="g-chips" data-single="role">${(ROLES.includes(p.role) || !p.role ? ROLES : [...ROLES, p.role]).map(r => `<button type="button" class="g-chip" aria-pressed="${p.role === r}" data-v="${esc(r)}">${r}</button>`).join('')}</div></div>`,
          `<label class="g-f"><span>College or institution</span><input name="institution" value="${esc(p.institution)}" autocomplete="organization" placeholder="Rangpur Medical College"></label>
           <label class="g-f"><span>Year</span><select name="study_year"><option value="">Select year</option>${YEARS.map(y => `<option${p.study_year === y ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
           <label class="g-f"><span>Country</span><input name="country" value="${esc(p.country)}" autocomplete="country-name" placeholder="Bangladesh"></label>`
        ][step];
        const g = shell(`
          <div class="gate-hero gate-me">
            <label class="g-pick" title="Change profile picture">
              ${p.avatar_url ? `<img class="g-avatar" src="${esc(p.avatar_url)}" alt="Your profile picture" referrerpolicy="no-referrer">` : `<span class="g-avatar ph">${esc((p.full_name || user.name || user.email || '?')[0].toUpperCase())}</span>`}
              <span class="g-cam" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span>
              <input type="file" accept="image/*" hidden data-avatar>
            </label>
            <span class="g-hint">Add a profile picture (optional)</span>
            <h1>${(existing && existing.completed) || state.admin ? 'Edit your profile' : 'Set up your profile'}</h1>
            <p>${esc(user.email || '')}</p></div>
          <div class="gate-card">
            <ol class="g-steps"${locked ? ' hidden' : ''}>${steps.map((s, i) => `<li class="${i < step ? 'done' : i === step ? 'on' : ''}"><i></i><span>${s}</span></li>`).join('')}</ol>
            <form class="g-form" novalidate>
              <div class="g-step">${body}</div>
              <p class="g-msg" role="status" aria-live="polite"></p>
              <div class="g-row">
                ${step ? '<button type="button" class="g-back">Back</button>' : ((existing && existing.completed) || state.admin ? '<button type="button" class="g-back" data-cancel>Cancel</button>' : '')}
                <button class="g-submit" type="submit">${step === last ? (locked ? 'Save' : 'Finish') : 'Next'}</button>
              </div>
            </form>
          </div>`);
        const msg = g.querySelector('.g-msg');
        const say = t => { msg.textContent = t; msg.dataset.bad = '1'; };
        const read = () => g.querySelectorAll('input[name],select[name]').forEach(i => { p[i.name] = i.value.trim(); });
        g.querySelectorAll('[data-single] .g-chip').forEach(b => b.onclick = () => { p.role = p.role === b.dataset.v ? '' : b.dataset.v; read(); draw(); });
        const pick = g.querySelector('[data-avatar]');
        pick.onchange = async () => {
          const f = pick.files && pick.files[0]; if (!f) return;
          read();
          const box = g.querySelector('.g-pick'); box.classList.add('busy');
          try { p.avatar_url = await store.uploadAvatar(await squareJpeg(f, 320)); draw(); }
          catch (err) { box.classList.remove('busy'); say(err.message || 'Could not upload that picture.'); }
        };
        const back = g.querySelector('.g-back');
        if (back) back.onclick = () => { if (back.hasAttribute('data-cancel')) { resolve(null); return; } read(); step--; draw(); };
        g.querySelector('form').onsubmit = async e => {
          e.preventDefault(); read();
          if (step === 0 && !p.full_name) return say('Enter your name.');
          if (step === 0 && !p.role) return say('Pick what describes you best.');
          if (step === 1 && !p.institution) return say('Enter your college or institution.');
          if (step < last) { step++; return draw(); }
          const btn = g.querySelector('.g-submit'); btn.disabled = true; btn.classList.add('busy');
          try {
            if (locked) return resolve(await store.updateProfile({ study_year: p.study_year, avatar_url: p.avatar_url || '' }));
            resolve(await store.saveProfile({ full_name: p.full_name, role: p.role, institution: p.institution, study_year: p.study_year, country: p.country, avatar_url: p.avatar_url || '' }));
          }
          catch (err) { btn.disabled = false; btn.classList.remove('busy'); say(err.message); }
        };
        const first = g.querySelector('input,select'); if (first && !('ontouchstart' in window)) first.focus();
      };
      draw();
    });
  }

  async function gate(store) {
    state.store = store;
    let user = await store.user();
    if (!user) { await signIn(store); user = await store.user(); }
    // Remove ?code= left by Google so a refresh does not retry it.
    if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
    state.user = user;
    state.admin = await store.isAdmin().catch(() => false);
    if (!state.admin) {
      try {
        state.profile = await store.getProfile();
        if (!state.profile || !state.profile.completed) state.profile = await profileForm(store, user, state.profile);
      } catch (e) { console.warn('Profile step skipped:', e.message); } // table not created yet: do not lock people out
    } else {
      // Admins skip the form at sign-in but can fill in or edit their profile from the account menu (no field lock).
      state.profile = await store.getProfile().catch(() => null) || { full_name: user.name, role: 'Admin' };
    }
    close();
  }

  function chipHtml() {
    if (!state.user) return '';
    const name = (state.profile && state.profile.full_name) || state.user.name || state.user.email || 'Account';
    const av = (state.profile && state.profile.avatar_url) || state.user.avatar;
    return `<button type="button" class="acct" data-account aria-haspopup="menu" aria-expanded="false" aria-label="Account menu">${av ? `<img src="${esc(av)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc(name[0].toUpperCase())}</span>`}</button>`;
  }

  document.addEventListener('click', async e => {
    const open = document.querySelector('.acct-menu');
    const btn = e.target.closest('[data-account]');
    if (open && !e.target.closest('.acct-menu')) { open.remove(); document.querySelectorAll('[data-account]').forEach(b => b.setAttribute('aria-expanded', 'false')); if (btn) return; }
    if (btn && state.user) {
      btn.setAttribute('aria-expanded', 'true');
      const name = (state.profile && state.profile.full_name) || state.user.name || 'Member';
      const m = document.createElement('div');
      m.className = 'acct-menu'; m.setAttribute('role', 'menu');
      m.innerHTML = `<div class="acct-who"><b>${esc(name)}</b><span>${esc(state.user.email || '')}</span>${state.profile && state.profile.role ? `<em>${esc(state.profile.role)}</em>` : ''}</div>
        <a role="menuitem" class="acct-link" href="#/membership">Membership</a><a role="menuitem" class="acct-link" href="#/inbox" data-msgs>Messages &amp; feedback <b class="nb" hidden></b></a><button role="menuitem" data-edit>Edit profile</button><button role="menuitem" data-out>Sign out</button>`;
      document.body.appendChild(m);
      const r = btn.getBoundingClientRect();
      m.style.top = r.bottom + 8 + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px';
      if (window.AV.push) window.AV.push.menuItem(m);
      if (window.AV.inbox) window.AV.inbox.refresh();
      m.querySelector('[data-out]').onclick = async () => { try { await state.store.signOut(); } finally { location.hash = '#/'; location.reload(); } };
      const ed = m.querySelector('[data-edit]');
      if (ed) ed.onclick = async () => {
        m.remove();
        const res = await profileForm(state.store, state.user, state.profile);
        if (res) state.profile = res;
        close();
        document.querySelectorAll('[data-account]').forEach(b => b.outerHTML = chipHtml());
      };
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.acct-menu')?.remove(); });

  window.AV.auth = { gate, chipHtml, state };
})();
