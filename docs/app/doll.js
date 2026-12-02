// Trendie paper doll (Lia, Dec 2): the 90s cartoon girl you pick on the Style DNA page
// and dress in the Dressing Room. The four girls are illustrations Lia made (dolls/*.webp): each one is
// cut out, the same size and lined up the same way (tank top starts at 40% of the height, feet at 98.5%),
// so clothes land in the same spots on every girl. Clothes are layered on top as cut-out photos.
// Your pick is saved to profiles.avatar, plus a copy in this browser.
const TrendieDoll = {
  GIRLS: [
    { id: 'babe', name: 'Babe', look: 'long brown hair' },
    { id: 'sporty', name: 'Sporty', look: 'blonde ponytail' },
    { id: 'artsy', name: 'Artsy', look: 'curly puff' },
    { id: 'diva', name: 'Diva', look: 'black bob' },
  ],
  DEFAULT: { girl: 'babe' },

  clean(a) {
    const girl = a && typeof a === 'object' && TrendieDoll.GIRLS.some(g => g.id === a.girl) ? a.girl : TrendieDoll.DEFAULT.girl;
    return { girl };
  },

  // account copy first (profiles.avatar), then this browser
  load(profile) {
    if (profile && profile.avatar) return TrendieDoll.clean(profile.avatar);
    return TrendieDoll.clean(profile && Trendie.local('avatar:' + profile.id));
  },

  // always keep a browser copy; also save to the account
  async save(profile, avatar) {
    const a = TrendieDoll.clean(avatar);
    Trendie.local('avatar:' + profile.id, a);
    try { await Trendie.saveProfile({ avatar: a }); return { synced: true, avatar: a }; }
    catch (e) { return { synced: false, avatar: a }; }
  },

  src(avatar) { return 'dolls/' + TrendieDoll.clean(avatar).girl + '_1.webp'; },

  // the doll in her white tank + bike shorts (500x1100 artwork). Kept the old name so pages didn't change.
  svg(avatar, opts = {}) {
    const g = TrendieDoll.GIRLS.find(x => x.id === TrendieDoll.clean(avatar).girl);
    const label = opts.label || `Your paper doll, ${g.name} (${g.look})`;
    return `<img class="doll-svg" src="${TrendieDoll.src(avatar)}" alt="${label}" draggable="false">`;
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
