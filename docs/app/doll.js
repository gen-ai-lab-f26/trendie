// Trendie paper doll (Lia, Dec 2): the 90s cartoon character you pick on the Style DNA page
// and dress in the Dressing Room. Drawn as one SVG; clothes are layered on top as cut-out photos.
// Your pick is saved to profiles.avatar when that column exists, and to this browser either way.
const TrendieDoll = {
  GIRLS: [
    { id: 'babe', name: 'Babe' },      // long straight hair
    { id: 'sporty', name: 'Sporty' },  // high ponytail
    { id: 'artsy', name: 'Artsy' },    // curly puff
    { id: 'diva', name: 'Diva' },      // chin-length bob
  ],
  SKINS: [['#fbe0cc', 'Light'], ['#f2c7a5', 'Fair'], ['#d9a07a', 'Tan'], ['#a8714f', 'Brown'], ['#6e4430', 'Deep']],
  HAIRS: [['#3b2416', 'Brown'], ['#f3d27a', 'Blonde'], ['#140810', 'Black'], ['#b5482a', 'Red'], ['#f08cb8', 'Pink']],
  DEFAULT: { girl: 'babe', skin: '#f2c7a5', hair: '#3b2416' },

  clean(a) {
    const d = TrendieDoll.DEFAULT;
    if (!a || typeof a !== 'object') return { ...d };
    return {
      girl: TrendieDoll.GIRLS.some(g => g.id === a.girl) ? a.girl : d.girl,
      skin: TrendieDoll.SKINS.some(s => s[0] === a.skin) ? a.skin : d.skin,
      hair: TrendieDoll.HAIRS.some(h => h[0] === a.hair) ? a.hair : d.hair,
    };
  },

  // account copy first (profiles.avatar), then this browser
  load(profile) {
    if (profile && profile.avatar) return TrendieDoll.clean(profile.avatar);
    return TrendieDoll.clean(profile && Trendie.local('avatar:' + profile.id));
  },

  // always keep a browser copy; also try the account. If the avatar column isn't there yet, the browser copy is enough.
  async save(profile, avatar) {
    const a = TrendieDoll.clean(avatar);
    Trendie.local('avatar:' + profile.id, a);
    try { await Trendie.saveProfile({ avatar: a }); return { synced: true, avatar: a }; }
    catch (e) { return { synced: false, avatar: a }; }
  },

  // the doll's hair, by girl. Back hair is drawn behind the head, front hair (bangs) over it.
  _hair(girl, c) {
    if (girl === 'sporty') return {
      back: `<path d="M128 40c22 6 30 28 22 52-4 12-10 20-8 34 1 8-6 10-9 2-4-12 4-26 2-40-2-14-10-22-14-26z" fill="${c}"/>`,
      front: `<path d="M62 70Q62 30 100 30T138 70Q128 48 100 46Q74 48 62 70z" fill="${c}"/><circle cx="130" cy="38" r="7" fill="#e0377f"/>` };
    if (girl === 'artsy') return {
      back: `<g fill="${c}"><circle cx="100" cy="44" r="40"/><circle cx="64" cy="64" r="26"/><circle cx="136" cy="64" r="26"/><circle cx="70" cy="96" r="18"/><circle cx="130" cy="96" r="18"/></g>`,
      front: `<g fill="${c}"><circle cx="80" cy="44" r="14"/><circle cx="100" cy="38" r="15"/><circle cx="120" cy="44" r="14"/></g>` };
    if (girl === 'diva') return {
      back: `<path d="M56 74Q54 26 100 26T144 74V110Q130 116 124 104V80H76V104Q70 116 56 110z" fill="${c}"/>`,
      front: `<path d="M60 74Q64 34 100 34T140 74Q120 58 100 62Q80 58 60 74z" fill="${c}"/>` };
    return { // babe: long and straight
      back: `<path d="M54 76Q52 24 100 24T146 76V176Q132 184 124 170V84H76V170Q68 184 54 176z" fill="${c}"/>`,
      front: `<path d="M62 72Q62 30 100 30T138 72Q126 50 100 50Q74 50 62 72z" fill="${c}"/>` };
  },

  // the whole doll in a tank top + underwear. viewBox 0 0 200 440.
  // opts.noTop / opts.noBottom leave the tank or underwear off when a real piece is worn there.
  // opts.base = ['top','bottom','dress','shoes']: white base shapes under pieces shown with the white-blend fallback,
  // so the photo's colors stay true instead of mixing with the skin under them.
  svg(avatar, opts = {}) {
    const a = TrendieDoll.clean(avatar), s = a.skin, ink = '#140810';
    const h = TrendieDoll._hair(a.girl, a.hair);
    const label = opts.label || 'Your paper doll';
    return `<svg viewBox="0 0 200 440" role="img" aria-label="${label}" class="doll-svg">
      ${h.back}
      <rect x="88" y="104" width="24" height="26" fill="${s}"/>
      <circle cx="100" cy="74" r="36" fill="${s}"/>
      ${h.front}
      <circle cx="87" cy="78" r="4" fill="${ink}"/><circle cx="113" cy="78" r="4" fill="${ink}"/>
      <circle cx="80" cy="90" r="5" fill="#f08cb8" opacity=".5"/><circle cx="120" cy="90" r="5" fill="#f08cb8" opacity=".5"/>
      <path d="M91 94Q100 102 109 94" stroke="#e0377f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <rect x="40" y="134" width="20" height="112" rx="10" fill="${s}"/><rect x="140" y="134" width="20" height="112" rx="10" fill="${s}"/>
      <path d="M66 128H134L130 214H70Z" fill="${s}"/>
      <rect x="77" y="250" width="20" height="148" rx="9" fill="${s}"/><rect x="103" y="250" width="20" height="148" rx="9" fill="${s}"/>
      <path d="M70 212H130L132 258H68Z" fill="${s}"/>
      ${opts.noTop ? '' : `<path d="M72 132H128L126 206H74Z" fill="#fbe3ee" stroke="${ink}" stroke-width="3"/>
      <path d="M84 132V122M116 132V122" stroke="${ink}" stroke-width="3"/>`}
      ${opts.noBottom ? '' : `<path d="M70 230H130L128 256Q114 262 100 252Q86 262 72 256Z" fill="#f5b8d2" stroke="${ink}" stroke-width="3"/>`}
      <rect x="71" y="398" width="28" height="12" rx="6" fill="#fbe3ee" stroke="${ink}" stroke-width="2"/><rect x="101" y="398" width="28" height="12" rx="6" fill="#fbe3ee" stroke="${ink}" stroke-width="2"/>
      ${TrendieDoll._bases(opts.base || [])}
    </svg>`;
  },

  _bases(list) {
    const has = (s) => list.includes(s);
    let out = '';
    if (has('top') || has('dress')) out += '<path d="M40 136Q40 124 66 122H134Q160 124 160 136V176H140V214H60V176H40Z" fill="#fff"/>';
    if (has('bottom') || has('dress')) out += '<path d="M66 206H134L130 398H104L100 262L96 398H70Z" fill="#fff"/>';
    if (has('dress')) out += '<path d="M60 210H140L156 380H44Z" fill="#fff"/>';
    if (has('shoes')) out += '<rect x="66" y="384" width="68" height="30" rx="8" fill="#fff"/>';
    return out;
  },

  // what part of the body a piece goes on, from its category or title
  slotOf(item) {
    const t = ((item && item.cat) || '') + ' ' + ((item && item.name) || '');
    if (/\b(shoes?|boots?|booties|sneakers?|heels?|loafers?|sandals?|mules?|clogs?|flats|pumps?|trainers?|slides|slippers?|uggs?)\b/i.test(t)) return 'shoes';
    if (/\b(dress(es)?|jumpsuits?|rompers?|gowns?|overalls?)\b/i.test(t)) return 'dress';
    if (/\b(jeans?|pants?|trousers?|skirts?|shorts|leggings?|joggers?|cargos?|slacks|sweatpants|capris?|bottoms?)\b/i.test(t)) return 'bottom';
    if (/\b(bags?|purses?|totes?|clutch|wallets?|hats?|caps?|beanies?|belts?|scarf|scarves|sunglasses|jewelry|necklaces?|earrings?|rings?|bracelets?|socks?)\b/i.test(t)) return 'extra';
    return 'top'; // tees, tops, shirts, blouses, sweaters, hoodies, jackets, coats, cardigans, vests…
  },
};
window.TrendieDoll = TrendieDoll;
