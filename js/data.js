// Data layer: Supabase (real backend) or localStorage (demo). Both expose the same API.
(function () {
  const REGIONS = ['Thorax', 'Abdomen', 'Pelvis and Perineum', 'Upper Limb', 'Lower Limb', 'Head and Neck', 'Neuroanatomy'];
  const cfg = window.APP_CONFIG || {};
  const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

  const local = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
  };

  function demoSeed() {
    const categories = [
      { id: 'c-viscera', slug: 'viscera-demonstration', name: 'Viscera Demonstration', icon: 'heart', accent: '#4fdbc8', sort_order: 1, description: 'Isolated organ prosections highlighting vascular supply and visceral topography.' },
      { id: 'c-cadaver', slug: 'cadaver-dissection', name: 'Cadaver Dissection', icon: 'scalpel', accent: '#4cd7f6', sort_order: 2, description: 'Step-by-step regional dissections preserving fascial planes and neurovascular bundles.' }
    ];
    const rows = [
      ['Mediastinum & Pericardial Sac', 'c-cadaver', 'Thorax', 1458, ['Pericardium', 'Phrenic nerve', 'Great vessels'], true],
      ['Coronary Vasculature & Cardiac Chambers', 'c-viscera', 'Thorax', 1122, ['Coronary arteries', 'Cardiac veins'], true],
      ['Brachial Plexus: Cords & Terminal Branches', 'c-cadaver', 'Upper Limb', 1750, ['Median nerve', 'Ulnar nerve', 'Radial nerve'], true],
      ['Hepatic Segments & Portal Triad', 'c-viscera', 'Abdomen', 905, ['Portal vein', 'Hepatic artery', 'Bile duct'], false],
      ['Circle of Willis & Cerebral Arteries', 'c-cadaver', 'Neuroanatomy', 1274, ['Circle of Willis'], false],
      ['Renal Hilum & Calyceal System', 'c-viscera', 'Abdomen', 870, ['Renal pelvis', 'Calyces'], false],
      ['Femoral Triangle & Inguinal Canal', 'c-cadaver', 'Lower Limb', 1185, ['Femoral nerve', 'Femoral artery', 'Inguinal canal'], false],
      ['Laryngeal Cartilages & Vocal Folds', 'c-viscera', 'Head and Neck', 982, ['Thyroid cartilage', 'Vocal folds'], false],
      ['Pelvic Viscera & Peritoneal Reflections', 'c-viscera', 'Pelvis and Perineum', 1360, ['Urinary bladder', 'Rectum'], false]
    ];
    const videos = rows.map((r, i) => ({
      id: 'demo-' + (i + 1), title: r[0], category_id: r[1], region: r[2], duration_seconds: r[3], structures: r[4], is_featured: r[5],
      youtube_id: null, subcategory: '', clinical_note: '', description: 'Sample entry. Add a YouTube link from the admin panel.',
      thumbnail_url: null, display_order: i + 1, is_published: true, views: 0,
      created_at: new Date(Date.UTC(2026, 0, i + 1)).toISOString()
    }));
    return { categories, videos };
  }

  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

  const demoMembers = () => {
    const d = n => new Date(Date.now() + n * 864e5).toISOString();
    return [
      { id: 'm1', full_name: 'Sample Student', email: 'student@example.com', role: 'Medical student', institution: 'Rangpur Medical College', study_year: '2nd year', created_at: d(-1), trial_ends_at: d(2), access_until: null, unlimited: false, status: 'trial' },
      { id: 'm2', full_name: 'Expired Member', email: 'expired@example.com', role: 'Medical student', institution: 'Sample Medical College', study_year: '3rd year', created_at: d(-9), trial_ends_at: d(-6), access_until: null, unlimited: false, status: 'expired' },
      { id: 'm3', full_name: 'Paid Member', email: 'paid@example.com', role: 'Doctor', institution: '', study_year: 'Intern', created_at: d(-20), trial_ends_at: d(-17), access_until: d(12), unlimited: false, status: 'paid' }
    ];
  };
  const demoPayments = () => [
    { id: 'p1', user_id: 'm2', trx_id: '9A1B2C3D4E', sender: '01700000000', amount: 39, status: 'pending', note: '', created_at: new Date().toISOString(), reviewed_at: null, full_name: 'Expired Member', email: 'expired@example.com', institution: 'Sample Medical College' }
  ];
  function demoStore() {
    let db = local.get('av_demo_db', null) || demoSeed();
    // Refresh sample text saved by an earlier version.
    db.videos.forEach(v => { if (/^Sample entry\. Admin panel theke/.test(v.description)) v.description = 'Sample entry. Add a YouTube link from the admin panel.'; });
    const save = () => { if (!local.set('av_demo_db', db)) throw new Error('Browser storage is full or blocked. Try a smaller thumbnail.'); };
    const mutate = fn => { const before = JSON.stringify(db); try { fn(); save(); } catch (e) { db = JSON.parse(before); throw e; } };
    const copy = v => JSON.parse(JSON.stringify(v));
    return {
      demo: true,
      async load() { return copy(db); },
      async isAdmin() { return true; },
      async signIn() {}, async signOut() {},
      async user() { return { id: 'demo', email: 'demo@local', name: 'Demo', avatar: '' }; },
      async getProfile() { return { completed: true, full_name: 'Demo' }; },
      async saveProfile(p) { return p; },
      async updateProfile(p) { return p; },
      uploadAvatar: blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }),
      async saveVideo(v) {
        mutate(() => {
          if (v.id) Object.assign(db.videos.find(x => x.id === v.id), v);
          else db.videos.push({ ...v, id: uid(), views: 0, created_at: new Date().toISOString() });
        });
        return [v.id ? db.videos.find(x => x.id === v.id) : db.videos[db.videos.length - 1]];
      },
      async savePush() {}, async removePush() {}, async pushCount() { return 0; }, async notifyVideo() { return { sent: 0, demo: true }; },
      async deleteVideo(id) { mutate(() => { db.videos = db.videos.filter(v => v.id !== id); }); },
      async saveCategory(c) {
        mutate(() => {
          if (db.categories.some(x => x.slug === c.slug && x.id !== c.id)) throw new Error('A category with this name already exists.');
          if (c.id) Object.assign(db.categories.find(x => x.id === c.id), c);
          else db.categories.push({ ...c, id: uid() });
        });
      },
      async deleteCategory(id) {
        mutate(() => {
          if (db.videos.some(v => v.category_id === id)) throw new Error('This category still has videos. Move or delete them first.');
          db.categories = db.categories.filter(c => c.id !== id);
        });
      },
      async addView(id) { const v = db.videos.find(x => x.id === id); if (v) { v.views++; local.set('av_demo_db', db); } },
      async likeInfo(id) { const L = local.get('av_demo_likes', []); return { n: L.length && L.includes(id) ? 1 : 0, mine: L.includes(id) }; },
      async setLike(id, on) { const L = local.get('av_demo_likes', []).filter(x => x !== id); if (on) L.push(id); local.set('av_demo_likes', L); return { n: on ? 1 : 0, mine: !!on }; },
      async uploadThumbnail(blob) {
        return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
      },
      async access() { return { status: 'admin' }; },
      async freeMode() { return !!db.free; },
      async setFreeMode(on) { mutate(() => { db.free = !!on; }); },
      async submitPayment() { throw new Error('Demo mode has no payments.'); },
      async adminPayments() { return copy(db.payments || (db.payments = demoPayments())); },
      async adminMembers() { return copy(db.members || (db.members = demoMembers())); },
      async updateMember(id, patch) { mutate(() => { db.members = db.members || demoMembers(); const m = db.members.find(x => x.id === id); if (!m) throw new Error('Member not found.'); Object.assign(m, patch); }); },
      async adminUploads(id) { return copy((db.uploads || []).filter(x => x.user_id === id)); },
      async thread(id) { return copy((db.msgs || []).filter(x => x.user_id === (id || 'demo'))); },
      async sendMessage({ uid: to, body, kind, fromAdmin }) { let row; mutate(() => { db.msgs = db.msgs || []; row = { id: uid(), user_id: to || 'demo', from_admin: !!fromAdmin, kind: kind || 'message', body, created_at: new Date().toISOString(), read_at: null }; db.msgs.push(row); }); return copy(row); },
      async markRead(id) { mutate(() => { (db.msgs || []).forEach(m => { if (id ? (m.user_id === id && !m.from_admin) : m.from_admin) m.read_at = m.read_at || new Date().toISOString(); }); }); },
      async unread() { const L = db.msgs || []; return { mine: L.filter(m => m.from_admin && !m.read_at).length, inbox: L.filter(m => !m.from_admin && !m.read_at).length }; },
      async adminThreads() {
        const by = {}; (db.msgs || []).forEach(m => { (by[m.user_id] = by[m.user_id] || []).push(m); });
        return Object.keys(by).map(k => { const L = by[k], last = L[L.length - 1], mem = (db.members || demoMembers()).find(x => x.id === k) || {}; return { user_id: k, full_name: mem.full_name || 'Demo member', email: mem.email || '', avatar_url: mem.avatar_url || '', last_body: last.body, last_at: last.created_at, last_from_admin: last.from_admin, unread: L.filter(m => !m.from_admin && !m.read_at).length, total: L.length }; }).sort((a, b) => b.last_at.localeCompare(a.last_at));
      },
      async approvePayment(id) { mutate(() => { const p = db.payments.find(x => x.id === id); if (p) { p.status = 'approved'; const m = db.members.find(x => x.id === p.user_id); if (m) { m.access_until = new Date(Math.max(Date.now(), Date.parse(m.access_until) || 0) + 30 * 864e5).toISOString(); m.status = 'paid'; } } }); },
      async rejectPayment(id, note) { mutate(() => { const p = db.payments.find(x => x.id === id); if (p) { p.status = 'rejected'; p.note = note || ''; } }); },
      async grantAccess(uid, days, unlimited) { mutate(() => { const m = db.members.find(x => x.id === uid); if (!m) return; if (unlimited) { m.unlimited = true; m.status = 'unlimited'; } else { m.access_until = new Date(Math.max(Date.now(), Date.parse(m.access_until) || 0) + days * 864e5).toISOString(); m.status = 'paid'; } }); },
      async manuals() { return []; },
      async manualUrls() { return { cover: '', pages: [], pdf: '' }; },
      async saveManual() { throw new Error('Connect Supabase to manage manuals.'); },
      async deleteManual() { throw new Error('Connect Supabase to manage manuals.'); },
      async uploadManualFile() { throw new Error('Connect Supabase to manage manuals.'); },
      async revokeAccess(uid) { mutate(() => { const m = db.members.find(x => x.id === uid); if (m) { m.unlimited = false; m.access_until = null; m.trial_ends_at = new Date().toISOString(); m.status = 'expired'; } }); },
      async changePassword() { throw new Error('Demo mode has no password.'); }
    };
  }

  function supabaseStore() {
    if (!window.supabase) throw new Error('Could not load the Supabase library. Check your connection and reload.');
    // The login is kept in localStorage and mirrored in IndexedDB. If the browser clears one of them the
    // other restores it, so people stay signed in on this device.
    const idb = (() => {
      let p;
      const open = () => p || (p = new Promise((res, rej) => {
        try {
          const r = indexedDB.open('av-auth', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('kv');
          r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
        } catch (e) { rej(e); }
      }));
      const run = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); })).catch(() => null);
      return { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)) };
    })();
    const authStorage = {
      async getItem(k) {
        let v = null;
        try { v = localStorage.getItem(k); } catch (e) { /* blocked */ }
        if (v == null) { v = await idb.get(k); if (v != null) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } }
        return v == null ? null : v;
      },
      async setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } await idb.set(k, v); },
      async removeItem(k) { try { localStorage.removeItem(k); } catch (e) { /* blocked */ } await idb.del(k); }
    };
    // Ask the browser not to clear this site's storage when it is short on space.
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not supported */ }
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, storage: authStorage } });
    // Signing out here must not sign the same account out on other devices.
    const localOut = () => sb.auth.signOut({ scope: 'local' });
    const ok = ({ data, error }) => {
      if (error) {
        if (error.code === '23505') throw new Error('That name is already in use.');
        if (error.code === '23503') throw new Error('This category still has videos. Move or delete them first.');
        throw new Error(error.message);
      }
      return data;
    };
    // RLS blocks a forbidden update/delete by matching zero rows without an error.
    const changed = res => { const d = ok(res); if (!d || !d.length) throw new Error('Nothing changed. Check your admin permission.'); return d; };
    const upsert = (table, row) => {
      const { id, ...body } = row;
      return id ? sb.from(table).update(body).eq('id', id).select().then(changed)
        : sb.from(table).insert(body).select().then(changed);
    };
    async function all(table, order) {
      const out = [];
      for (let from = 0; ; from += 1000) {
        const page = ok(await sb.from(table).select('*').order(order).order('id').range(from, from + 999));
        out.push(...page);
        if (page.length < 1000) return out;
      }
    }
    return {
      demo: false,
      async load() {
        const [categories, videos] = await Promise.all([all('categories', 'sort_order'), all('videos', 'display_order')]);
        return { categories, videos };
      },
      async isAdmin() {
        const { data } = await sb.auth.getSession();
        if (!data.session) return false;
        return ok(await sb.rpc('is_admin')) === true;
      },
      async signIn(email, password) {
        ok(await sb.auth.signInWithPassword({ email, password }));
        if (ok(await sb.rpc('is_admin')) !== true) { await localOut(); throw new Error('This account is not an admin.'); }
      },
      async user() {
        let { data, error } = await sb.auth.getSession();
        // A network hiccup while the token is renewed must not look like being signed out: try once more.
        if (!data.session && error) { await new Promise(r => setTimeout(r, 800)); ({ data } = await sb.auth.getSession()); }
        const u = data.session && data.session.user;
        if (!u) return null;
        const m = u.user_metadata || {};
        return { id: u.id, email: u.email, name: m.full_name || m.name || '', avatar: m.avatar_url || m.picture || '' };
      },
      async signInGoogle() {
        ok(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } }));
      },
      async emailSignIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); },
      async emailSignUp(email, password, name) {
        const d = ok(await sb.auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname } }));
        return { needsConfirm: !d.session };
      },
      async resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
      async uploadAvatar(blob) {
        const { data: s } = await sb.auth.getSession();
        if (!s.session) throw new Error('Please sign in again.');
        const path = s.session.user.id + '/avatar.jpg';
        ok(await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: true }));
        return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
      },
      async getProfile() {
        const { data: s } = await sb.auth.getSession();
        if (!s.session) return null;
        return ok(await sb.from('profiles').select('*').eq('id', s.session.user.id).maybeSingle());
      },
      async updateProfile(patch) {
        const { data: s } = await sb.auth.getSession();
        if (!s.session) throw new Error('Please sign in again.');
        return ok(await sb.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', s.session.user.id).select().single());
      },
      async saveProfile(p) {
        const { data: s } = await sb.auth.getSession();
        if (!s.session) throw new Error('Please sign in again.');
        const row = { id: s.session.user.id, ...p, completed: true, updated_at: new Date().toISOString() };
        return ok(await sb.from('profiles').upsert(row).select().single());
      },
      async signOut() { await localOut(); },
      saveVideo: v => upsert('videos', v),
      deleteVideo: id => sb.from('videos').delete().eq('id', id).select().then(changed),
      saveCategory: c => upsert('categories', c),
      deleteCategory: id => sb.from('categories').delete().eq('id', id).select().then(changed),
      async addView(id) { await sb.rpc('increment_views', { video_id: id }); },
      async savePush(sub) { const k = sub.keys || {}; ok(await sb.rpc('av_save_push', { ep: sub.endpoint, p256: k.p256dh, au: k.auth })); },
      async removePush(endpoint) { ok(await sb.rpc('av_remove_push', { ep: endpoint })); },
      async pushCount() { return ok(await sb.rpc('av_push_count')); },
      async notifyVideo(id, force) {
        const { data, error } = await sb.functions.invoke('notify-new-video', { body: { video_id: id, force: !!force } });
        if (error) { let m = error.message; try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch (_) {} throw new Error(m); }
        return data;
      },
      async likeInfo(id) { return ok(await sb.rpc('av_like_info', { vid: id })); },
      async setLike(id, on) { return ok(await sb.rpc('av_set_like', { vid: id, on_off: !!on })); },
      async uploadThumbnail(blob) {
        const path = uid() + '.jpg';
        ok(await sb.storage.from('thumbnails').upload(path, blob, { contentType: 'image/jpeg' }));
        return sb.storage.from('thumbnails').getPublicUrl(path).data.publicUrl;
      },
      async manuals() { return ok(await sb.from('manuals').select('*').order('sort_order').order('created_at')); },
      async manualUrls(m) {
        const pn = n => `${m.id}/p${String(n).padStart(2, '0')}.webp`;
        const paths = [`${m.id}/cover.webp`, ...Array.from({ length: m.pages }, (_, i) => pn(i + 1))];
        const out = { cover: '', pages: [], pdf: '' };
        const r = await sb.storage.from('manuals').createSignedUrls(paths, 3600);
        const by = {}; (r.data || []).forEach(x => { if (x.signedUrl) by[x.path] = x.signedUrl; });
        out.cover = by[paths[0]] || by[pn(1)] || '';
        out.pages = paths.slice(1).map(p => by[p] || '');
        const pdf = await sb.storage.from('manuals').createSignedUrl(`${m.id}/guide.pdf`, 3600, { download: (m.title || m.id).replace(/[^\w ()-]+/g, '') + '.pdf' });
        out.pdf = (pdf.data && pdf.data.signedUrl) || '';
        return out;
      },
      async saveManual(m) { return ok(await sb.from('manuals').upsert(m).select().single()); },
      async deleteManual(id) {
        const f = await sb.storage.from('manuals').list(id, { limit: 500 });
        const names = (f.data || []).map(x => `${id}/${x.name}`);
        if (names.length) ok(await sb.storage.from('manuals').remove(names));
        ok(await sb.from('manuals').delete().eq('id', id));
      },
      async uploadManualFile(id, name, blob, type) { ok(await sb.storage.from('manuals').upload(`${id}/${name}`, blob, { contentType: type, upsert: true, cacheControl: '3600' })); },
      async access() { return ok(await sb.rpc('av_my_access')); },
      async freeMode() { return !!ok(await sb.rpc('av_free_mode')); },
      async setFreeMode(on) { ok(await sb.rpc('av_admin_set_free', { enable: !!on })); },
      async submitPayment(trx, sender) { return ok(await sb.rpc('av_submit_payment', { trx, sender_number: sender || '' })); },
      async adminPayments() { return ok(await sb.rpc('av_admin_payments')); },
      async adminMembers() { return ok(await sb.rpc('av_admin_members')); },
      async updateMember(id, patch) { ok(await sb.rpc('av_admin_update_member', { uid: id, patch })); },
      async adminUploads(id) { return ok(await sb.rpc('av_admin_uploads', { uid: id })); },
      async thread(id) {
        const { data: s } = await sb.auth.getSession(); const me = s.session && s.session.user.id; if (!me) return [];
        return ok(await sb.from('av_messages').select('*').eq('user_id', id || me).order('created_at').limit(500));
      },
      async sendMessage({ uid: to, body, kind, fromAdmin }) {
        const { data: s } = await sb.auth.getSession(); const me = s.session && s.session.user.id; if (!me) throw new Error('Please sign in again.');
        const row = ok(await sb.from('av_messages').insert({ user_id: to || me, from_admin: !!fromAdmin, kind: kind || 'message', body }).select().single());
        // Push alert to the other side. The message is already saved, so a failure here is not an error.
        sb.functions.invoke('notify-message', { body: { message_id: row.id } }).catch(() => {});
        return row;
      },
      async markRead(id) { ok(await sb.rpc('av_mark_read', id ? { uid: id } : {})); },
      async unread() { return ok(await sb.rpc('av_unread')) || { mine: 0, inbox: 0 }; },
      async adminThreads() { return ok(await sb.rpc('av_admin_threads')); },
      async approvePayment(id) { ok(await sb.rpc('av_admin_approve', { pid: id, days: 30 })); },
      async rejectPayment(id, note) { ok(await sb.rpc('av_admin_reject', { pid: id, why: note || '' })); },
      async grantAccess(uid, days, unlimited) { ok(await sb.rpc('av_admin_grant', { uid, days: days || 0, make_unlimited: !!unlimited })); },
      async revokeAccess(uid) { ok(await sb.rpc('av_admin_revoke', { uid })); },
      async changePassword(password) { ok(await sb.auth.updateUser({ password })); }
    };
  }

  window.AV = { REGIONS, local, configured, createStore: () => (configured ? supabaseStore() : demoStore()) };
})();
