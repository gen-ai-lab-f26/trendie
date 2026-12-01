// Trendie: accounts + saved closet, backed by Supabase.
// The publishable key below is meant to be public. Row Level Security on the
// `profiles` table makes sure each signed-in user can only read/write their own row.
// NEVER put the secret / service_role key in this file.
const SUPABASE_URL = 'https://lvgcpwdzmqgsqnocoibt.supabase.co';
const SUPABASE_KEY = 'sb_publishable__ghKK2-XQnEICx2YOvtN6A__kqy6UBb';

const Trendie = {
  sb: window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY),
  _profile: null,

  // ---- small browser cache (also holds a profile waiting for email confirmation)
  local(key, value) {
    try {
      if (value === undefined) { const v = localStorage.getItem('trendie:' + key); return v ? JSON.parse(v) : null; }
      if (value === null) localStorage.removeItem('trendie:' + key);
      else localStorage.setItem('trendie:' + key, JSON.stringify(value));
    } catch (e) { return null; }
  },

  async user() {
    const { data } = await Trendie.sb.auth.getSession();
    return data.session?.user || null;
  },

  // Use on every page behind the closet doors. Sends you to log in if needed,
  // and to sign up if you're logged in but never finished your profile.
  async requireProfile() {
    const user = await Trendie.user();
    if (!user) { location.replace('login.html'); return null; }
    let profile = await Trendie.loadProfile(user);
    if (!profile) {
      // finished signup before confirming email? save that profile now
      const pending = Trendie.local('pendingProfile');
      if (pending && pending.email?.toLowerCase() === user.email?.toLowerCase()) {
        profile = await Trendie.saveProfile({ ...pending });
        Trendie.local('pendingProfile', null);
      }
    }
    if (!profile) { location.replace('signup.html'); return null; }
    return profile;
  },

  async loadProfile(user) {
    user = user || await Trendie.user();
    if (!user) return null;
    const { data, error } = await Trendie.sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) { console.error(error); return null; }
    Trendie._profile = data;
    return data;
  },

  // upsert any subset of profile fields for the signed-in user
  async saveProfile(fields) {
    const user = await Trendie.user();
    if (!user) throw new Error('Not signed in');
    const row = { ...fields, id: user.id, email: user.email, updated_at: new Date().toISOString() };
    delete row.password;
    const { data, error } = await Trendie.sb.from('profiles').upsert(row).select().single();
    if (error) throw error;
    Trendie._profile = data;
    return data;
  },

  // Ask the backend (Supabase Edge Function "style-dna") to read your pins + Pinterest board once
  // and save a style summary to your profile. The Claude API key lives on the backend, never here.
  async readTaste() {
    const { data, error } = await Trendie.sb.functions.invoke('style-dna', { method: 'POST' });
    if (error) {
      let msg = 'Trendie could not read your Pinterest right now.';
      try { const body = await error.context.json(); if (body?.error) msg = body.error; } catch (e) {}
      throw new Error(msg);
    }
    if (Trendie._profile) Trendie._profile.style_dna = data.style_dna;
    return data.style_dna;
  },

  // Ask the backend (Supabase Edge Function "shop-search") for REAL products with photos, searched from NYC.
  // The SerpApi key lives on the backend, never here. Each call spends 1 of the monthly searches, so callers save the results.
  async shopSearch(params) {
    const { data, error } = await Trendie.sb.functions.invoke('shop-search', { method: 'POST', body: params });
    if (error) {
      let msg = 'Live search is down right now.';
      try { const body = await error.context.json(); if (body?.error) msg = body.error; } catch (e) {}
      throw new Error(msg);
    }
    return data;
  },

  async logout() {
    await Trendie.sb.auth.signOut();
    location.href = 'index.html';
  },

  // wire up any "Log out" link on the page
  bindLogout() {
    document.querySelectorAll('[data-logout]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); Trendie.logout(); }));
  },

  // ---- chip helpers (toggle buttons)
  chips(container, single, onChange) {
    container.addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      if (single) container.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', single ? 'true' : String(b.getAttribute('aria-pressed') !== 'true'));
      onChange && onChange();
    });
  },
  picked(container) {
    return [...container.querySelectorAll('.chip[aria-pressed="true"]')].map(c => c.dataset.v);
  },
  setPicked(container, values) {
    container.querySelectorAll('.chip').forEach(c =>
      c.setAttribute('aria-pressed', String((values || []).includes(c.dataset.v))));
  },

  // friendlier auth errors
  niceError(err) {
    const m = (err?.message || String(err)).toLowerCase();
    if (m.includes('invalid login')) return 'Wrong email or password.';
    if (m.includes('already registered') || m.includes('already been registered')) return 'That email already has a closet. Log in instead.';
    if (m.includes('email not confirmed')) return 'Confirm your email first. Check your inbox (and spam).';
    if (m.includes('rate limit')) return 'Too many tries. Wait a minute and try again.';
    if (m.includes('password')) return 'Password needs at least 8 characters.';
    return 'Something went wrong: ' + (err?.message || err);
  }
};
