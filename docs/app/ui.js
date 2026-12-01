// Trendie UI chrome: Win98 title bars, taskbar + Start menu, clock, sound, pixel pet, dialogs.
// All icons are drawn here (no Microsoft artwork).
(() => {
  const ICONS = {
    hanger: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M7 2h2v1h1v2H9V4H8v2h1v1h1v1h2v1h2v1h1v2H1v-2h1V9h2V8h2V7h1V6h1V5H7z" fill="#15090f"/><path d="M3 11h10v-1h-1V9h-2V8H9V7H7v1H6v1H4v1H3z" fill="#f5b8d2"/></svg>',
    closet: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 1h12v14H2z" fill="#15090f"/><path d="M3 2h4.5v12H3zM8.5 2H13v12H8.5z" fill="#d8357a"/><path d="M6 7h1v2H6zM9 7h1v2H9z" fill="#fff"/></svg>',
    search: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M4 1h5v1h1v1h1v5h-1v1H9v1H4V9H3V8H2V3h1V2h1z" fill="#15090f"/><path d="M4 2h5v1h1v5H9v1H4V8H3V3h1z" fill="#bfe9ff"/><path d="M10 10h2v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1z" fill="#15090f"/></svg>',
    bag: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M5 2h6v1h1v3h2v9H2V6h2V3h1z" fill="#15090f"/><path d="M3 7h10v7H3z" fill="#d8357a"/><path d="M6 3h4v3H9V4H7v2H6z" fill="#f5b8d2"/></svg>',
    soundOn: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 6h3l3-3h1v10H8l-3-3H2z" fill="#15090f"/><path d="M11 5h1v1h1v4h-1v1h-1v-1h1V6h-1z" fill="#0a1f8f"/></svg>',
    soundOff: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 6h3l3-3h1v10H8l-3-3H2z" fill="#15090f"/><path d="M11 6h1v1h1V6h1v1h-1v2h1v1h-1V9h-1v1h-1V9h1V7h-1z" fill="#c00"/></svg>',
    pet: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M5 3h6v1h2v2h1v6h-1v1h-2v1H5v-1H3v-1H2V6h1V4h2z" fill="#15090f"/><path d="M5 4h6v1h1v1h1v6h-1v1H4v-1H3V6h1V5h1z" fill="#f5b8d2"/><path d="M5 7h2v2H5zM9 7h2v2H9z" fill="#15090f"/><path d="M7 10h2v1H7z" fill="#d8357a"/></svg>',
    dress: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M6 1h1v2h2V1h1v3h1v2h-1v2h1v1h1v2h1v2h1v2H1v-2h1v-2h1V9h1V8h1V6H4V4h1V3h1z" fill="#15090f"/><path d="M6 4h4v2H9v3h1v1h1v2h1v1H4v-1h1v-2h1V9h1V6H6z" fill="#7a5cff"/></svg>',
    exit: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 1h8v4H9V2H3v12h6v-3h1v4H2z" fill="#15090f"/><path d="M3 2h6v3H8v6h1v3H3z" fill="#f5b8d2"/><path d="M8 7h4V5h1v1h1v1h1v2h-1v1h-1v1h-1V9H8z" fill="#d8357a"/></svg>',
    heart: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M2 3h4v1h1v1h2V4h1V3h4v1h1v5h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3V9H2V8H1V4h1z" fill="#15090f"/><path d="M3 4h2v1h1v1h4V5h1V4h2v4h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5V9H4V8H3z" fill="#d8357a"/></svg>',
    info: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#0a1f8f" stroke="#15090f" stroke-width="2"/><rect x="14" y="13" width="4" height="11" fill="#fff"/><rect x="14" y="7" width="4" height="4" fill="#fff"/></svg>',
    warn: '<svg viewBox="0 0 32 32"><path d="M16 3l14 26H2z" fill="#ffd23f" stroke="#15090f" stroke-width="2"/><rect x="14" y="11" width="4" height="10" fill="#15090f"/><rect x="14" y="23" width="4" height="4" fill="#15090f"/></svg>',
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('trendie:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('trendie:' + k, JSON.stringify(v)); } catch (e) {} },
  };

  // ---------- sound (on by default, user can mute from the tray) ----------
  let ctx = null;
  function audio() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} return ctx; }
  function tone(freq, start, dur, type = 'square', gain = 0.06) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, a.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
    o.connect(g).connect(a.destination); o.start(a.currentTime + start); o.stop(a.currentTime + start + dur + 0.02);
  }
  const Sound = {
    on() { return store.get('sound', true); },
    chaChing() { if (!Sound.on()) return; tone(988, 0, 0.08); tone(1319, 0.08, 0.35, 'triangle', 0.08); tone(2637, 0.1, 0.25, 'sine', 0.03); },
    ding() { if (!Sound.on()) return; tone(784, 0, 0.12, 'triangle', 0.07); tone(1175, 0.1, 0.25, 'triangle', 0.06); },
    pop() { if (!Sound.on()) return; tone(660, 0, 0.06, 'square', 0.04); },
  };

  // ---------- title bars on any [data-title] window ----------
  function titleBars(root = document) {
    root.querySelectorAll('[data-title]:not(.has-bar)').forEach(win => {
      const body = document.createElement('div'); body.className = 'win-body';
      const status = [...win.children].filter(c => c.classList.contains('status-bar'));
      status.forEach(c => c.remove());
      while (win.firstChild) body.appendChild(win.firstChild);
      const icon = ICONS[win.dataset.icon || 'hanger'] || ICONS.hanger;
      win.innerHTML = `<div class="title-bar"><div class="title-bar-text">${icon}${esc(win.dataset.title)}</div>
        <div class="title-bar-controls"><button class="btn98" type="button" aria-label="Minimize" tabindex="-1"></button><button class="btn98" type="button" aria-label="Maximize" tabindex="-1"></button><button class="btn98" type="button" aria-label="Close" tabindex="-1"></button></div></div>`;
      win.appendChild(body);
      status.forEach(c => win.appendChild(c));
      win.classList.add('has-bar');
      // the fake buttons do something small and harmless
      win.querySelector('[aria-label=Close]').addEventListener('click', () => { Sound.pop(); win.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 }); });
    });
  }

  // ---------- dialog ----------
  function dialog({ title = 'Trendie', text = '', icon = 'info', ok = 'OK', cancel = null }) {
    return new Promise(resolve => {
      const back = document.createElement('div'); back.className = 'dialog-back';
      back.innerHTML = `<div class="window dialog" role="alertdialog" aria-labelledby="dlgT" aria-describedby="dlgB">
        <div class="title-bar"><div class="title-bar-text" id="dlgT">${esc(title)}</div><div class="title-bar-controls"><button class="btn98" aria-label="Close" data-r="0"></button></div></div>
        <div class="window-body">${ICONS[icon] || ICONS.info}<div id="dlgB">${text}</div></div>
        <div class="actions"><button class="btn98 default" data-r="1">${esc(ok)}</button>${cancel ? `<button class="btn98" data-r="0">${esc(cancel)}</button>` : ''}</div></div>`;
      document.body.appendChild(back);
      back.querySelector('.default').focus();
      const done = (r) => { back.remove(); document.removeEventListener('keydown', key); resolve(r); };
      const key = (e) => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', key);
      back.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
    });
  }

  // ---------- taskbar ----------
  function taskbar() {
    if (document.querySelector('.taskbar')) return;
    // links from the old top bar become Start menu items
    const old = [...document.querySelectorAll('.topbar nav a')].map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim(), logout: a.hasAttribute('data-logout') }));
    const base = [
      { href: 'index.html', text: 'Trendie home', icon: 'hanger' },
      { href: 'vibe.html', text: 'Find outfits', icon: 'search' },
      { href: 'results.html', text: 'My picks', icon: 'hanger' },
      { href: 'saved.html', text: 'Saved ♥', icon: 'heart' },
      { href: 'fits.html', text: 'My fits (saved outfits)', icon: 'dress' },
      { href: 'cart.html', text: 'Shopping bag', icon: 'bag' },
      { href: 'taste.html', text: 'My style DNA', icon: 'pet' },
      { href: 'signup.html', text: 'Edit my profile + sizes', icon: 'closet' },
    ];
    const seen = new Set(base.map(b => b.href));
    const extra = old.filter(o => !seen.has(o.href) && !o.logout && o.href !== '#');
    // pages behind the login get one-click buttons on the taskbar (always visible), in the order you shop:
    // find outfits → your picks → saved → my fits → bag. Logged-out pages (home, log in, sign up) keep the plain taskbar.
    const APP = ['vibe.html', 'results.html', 'saved.html', 'fits.html', 'cart.html', 'taste.html'];
    const page = (location.pathname.split('/').pop() || 'index.html');
    const inApp = APP.includes(page);
    // everything from the Start menu, laid out flat on the taskbar so nothing is hidden behind a click
    const quick = [
      { href: 'index.html', text: 'Home', icon: 'hanger' },
      { href: 'vibe.html', text: 'Find outfits', icon: 'search' },
      { href: 'results.html', text: 'My picks', icon: 'hanger' },
      { href: 'saved.html', text: 'Saved', icon: 'heart', count: 'saved' },
      { href: 'fits.html', text: 'My fits', icon: 'dress', count: 'fits' },
      { href: 'cart.html', text: 'Bag', icon: 'bag', count: 'bag' },
      { href: 'taste.html', text: 'Style DNA', icon: 'pet' },
      { href: 'signup.html', text: 'Edit profile', icon: 'closet' },
      { soon: true, text: 'Avatar try-on', icon: 'dress' },
      { logout: true, text: 'Log out', icon: 'exit' },
    ];
    const quickBtn = (q) => {
      const ic = ICONS[q.icon].replace('<svg', '<svg width="16" height="16" aria-hidden="true"');
      if (q.soon) return `<span class="btn98 soon" title="${q.text}: coming soon (under construction)" aria-disabled="true">${ic}<span class="lbl">${q.text}</span><i class="wip"></i></span>`;
      if (q.logout) return `<a class="btn98" href="#" data-tb-logout title="Log out">${ic}<span class="lbl">${q.text}</span></a>`;
      return `<a class="btn98" href="${q.href}"${q.href === page ? ' aria-current="page"' : ''} title="${q.text}">${ic}<span class="lbl">${q.text}</span>${q.count ? `<b class="count" data-count="${q.count}" hidden></b>` : ''}</a>`;
    };
    const logout = old.some(o => o.logout);
    const title = document.title.replace(/^Trendie\s*[–-]\s*/, '') || 'Trendie';

    const bar = document.createElement('div'); bar.className = 'taskbar';
    bar.innerHTML = `
      <button class="btn98 start" type="button" aria-haspopup="menu" aria-expanded="false">${ICONS.hanger}Start</button>
      ${inApp
        ? `<nav class="task quick" aria-label="Trendie">${quick.map(quickBtn).join('')}</nav>`
        : `<div class="task"><button class="btn98" type="button" tabindex="-1">${ICONS.hanger.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px;margin-right:6px"')}${esc(title)}</button></div>`}
      <div class="tray">
        <span class="pet" title="Your closet pal">${ICONS.pet}</span>
        <button type="button" class="snd" aria-label="Sound on"></button>
        <span class="clock"></span>
      </div>`;
    document.body.appendChild(bar);

    const menu = document.createElement('div'); menu.className = 'startmenu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    menu.innerHTML = `<div class="side">Trendie 98</div><ul>
      ${base.concat(extra).map(b => `<li><a role="menuitem" href="${esc(b.href)}">${ICONS[b.icon] ? ICONS[b.icon].replace('<svg', '<svg width="20" height="20"') : ''}${esc(b.text)}</a></li>`).join('')}
      <li><span class="soon">Avatar try-on <i class="wip" title="Under construction">wip</i></span></li>
      <li><hr></li>
      ${logout ? '<li><a role="menuitem" href="#" data-logout>Log out…</a></li>' : '<li><a role="menuitem" href="login.html">Log in…</a></li>'}
    </ul>`;
    document.body.appendChild(menu);
    // highlight the page you're on (signup/taste count as your closet setup, results as search)
    const here = (location.pathname.split('/').pop() || 'index.html');
    const alias = { 'results.html': 'vibe.html', 'reset.html': 'login.html', 'signup.html': 'index.html' };
    const cur = [...menu.querySelectorAll('a[href]')].find(a => a.getAttribute('href') === here)
      || [...menu.querySelectorAll('a[href]')].find(a => a.getAttribute('href') === alias[here]);
    if (cur) cur.setAttribute('aria-current', 'page');
    const start = bar.querySelector('.start');
    const toggle = (open) => { menu.hidden = !open; start.setAttribute('aria-expanded', String(open)); if (open) { Sound.pop(); (cur || menu.querySelector('a')).focus({ preventScroll: true }); } };
    start.addEventListener('click', (e) => { e.stopPropagation(); toggle(menu.hidden); });
    document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) toggle(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); start.focus(); } });
    if (window.Trendie && Trendie.bindLogout) Trendie.bindLogout();
    bar.querySelector('[data-tb-logout]')?.addEventListener('click', (e) => { e.preventDefault(); if (typeof Trendie !== 'undefined') Trendie.logout(); });

    // live counts on the Saved + Bag buttons (saved lives in this browser, the bag in your profile)
    if (inApp) {
      const counts = () => {
        const T = typeof Trendie !== 'undefined' ? Trendie : null; // store.js's const, not on window
        const id = T?._profile?.id;
        let saved = 0;
        try { saved = id ? (JSON.parse(localStorage.getItem('trendie:saved:' + id) || '[]') || []).length : 0; } catch (e) {}
        const bag = (T?._profile?.cart || []).length;
        const fits = (T?._profile?.outfits || []).length;
        bar.querySelectorAll('[data-count]').forEach(b => {
          const n = { saved, bag, fits }[b.dataset.count] || 0;
          b.hidden = !n; b.textContent = n;
        });
      };
      counts(); setInterval(counts, 1500);
    }

    // sound toggle
    const snd = bar.querySelector('.snd');
    const drawSnd = () => { const on = Sound.on(); snd.innerHTML = on ? ICONS.soundOn : ICONS.soundOff; snd.setAttribute('aria-label', on ? 'Sound on (click to mute)' : 'Sound off (click to unmute)'); };
    snd.addEventListener('click', () => { store.set('sound', !Sound.on()); drawSnd(); Sound.ding(); });
    drawSnd();

    // clock
    const clock = bar.querySelector('.clock');
    const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
    tick(); setInterval(tick, 15000);
  }

  function pet() {
    const p = document.querySelector('.pet'); if (!p) return;
    p.classList.remove('happy'); void p.offsetWidth; p.classList.add('happy');
  }

  // ---------- save the pieces in your bag as one named outfit ----------
  async function saveFit(items) {
    if (!items || !items.length) {
      await dialog({ title: 'My fits', icon: 'info', text: 'Add a few pieces to your bag first, then save them together as a fit.', ok: 'OK' });
      return null;
    }
    let name = '';
    const p = dialog({ title: 'Save this fit', icon: 'info', ok: 'Save fit', cancel: 'Cancel',
      text: `<b>Name this outfit</b><br><span style="font-size:14px">${items.length} piece${items.length === 1 ? '' : 's'} · $${items.reduce((s, c) => s + (Number(c.price) || 0), 0)}</span>
        <input id="fitName" maxlength="40" placeholder="e.g. Friday in the LES" style="display:block;width:100%;margin-top:10px;font:16px var(--body, inherit);padding:6px 8px">` });
    const input = document.getElementById('fitName');
    if (input) {
      input.focus();
      input.addEventListener('input', () => { name = input.value; });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); document.querySelector('.dialog .default')?.click(); } });
    }
    if (!(await p)) return null;
    try {
      const fit = await Trendie.saveOutfit(name || 'My fit', items);
      Sound.chaChing(); pet();
      await dialog({ title: 'Saved!', icon: 'info', text: `<b>${esc(fit.name)}</b> is in <b>My fits</b>. You can put it back in your bag any time.`, ok: 'Cool' });
      return fit;
    } catch (e) {
      await dialog({ title: 'Hmm', icon: 'warn', text: 'Couldn\'t save that fit: ' + esc(e.message || e), ok: 'OK' });
      return null;
    }
  }

  // ---------- live store stock for one pick, matched to your size + department ----------
  async function stockCheck(item, btn) {
    const was = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Checking stores…'; }
    let d;
    try { d = await Trendie.stockCheck(item); }
    catch (e) { if (btn) { btn.disabled = false; btn.textContent = was; } return dialog({ title: 'Stock check', icon: 'warn', text: esc(e.message || e), ok: 'OK' }); }
    if (btn) { btn.disabled = false; btn.textContent = was; }
    const kindName = { top: 'top', bottom: 'bottom / waist', shoe: 'shoe' }[d.kind] || 'size';
    const ys = d.your_size || {};
    const sizeLine = {
      'available': `✅ <b>Your ${kindName} size (${esc(ys.size)}) is available.</b>`,
      'sold-out': `❌ <b>Your ${kindName} size (${esc(ys.size)}) is sold out</b> right now.`,
      'not-offered': `⚠️ This piece doesn't come in your ${kindName} size (${esc(ys.size)}).`,
      'not-listed': `❔ Google doesn't list sizes for this one. Ask for a ${esc(ys.size)} at the store.`,
      'no-size': `❔ Add your ${kindName} size in your profile to check it.`,
    }[ys.status] || '';
    const sizes = (d.sizes || []).length ? `<div style="font-size:13px;margin-top:4px">Sizes: ${d.sizes.map(z => z.available ? esc(z.name) : `<s>${esc(z.name)}</s>`).join(' · ')}</div>` : '';
    const stockTxt = { in: 'In stock', low: 'Low stock', out: 'Sold out', unknown: 'Stock not listed' };
    const rows = (d.stores || []).map(st => `<li style="margin:6px 0">${st.nearby ? '<b style="background:var(--hot);color:#fff;padding:0 5px;font-size:12px">NEAR YOU</b> ' : ''}${st.link ? `<a href="${esc(st.link)}" target="_blank" rel="noopener">${esc(st.name)}</a>` : esc(st.name)} · ${esc(st.price || '')} · <i>${stockTxt[st.stock] || ''}</i>${st.notes?.length ? `<div style="font-size:12px;color:#555">${st.notes.map(esc).join(' · ')}</div>` : ''}</li>`).join('');
    return dialog({ title: 'Live store stock', icon: ys.status === 'sold-out' ? 'warn' : 'info', ok: 'Got it',
      text: `<div style="max-height:55vh;overflow:auto;font-size:15px"><b>${esc(d.title || item.name)}</b><br>${sizeLine}${sizes}
        ${d.dept_warning ? `<div style="margin-top:6px">⚠️ Heads up: this is listed for the other department.</div>` : ''}
        <div style="margin-top:10px"><b>Stores carrying it</b>${rows ? `<ul style="padding-left:18px;margin:4px 0">${rows}</ul>` : '<div>Google didn\'t list stores for this one.</div>'}</div>
        <div style="font-size:12px;color:#555;margin-top:6px">Live from Google Shopping just now. Size availability is per product, not per store, so call ahead before you go.</div></div>` });
  }

  window.TrendieUI = { ICONS, Sound, dialog, titleBars, pet, esc, saveFit, stockCheck };
  const boot = () => { titleBars(); taskbar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
