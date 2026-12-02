// Trendie host girl (Lia, Dec 2): the 90s cartoon girl you pick on the Style DNA page; she presents
// your outfit board in the Dressing room (she was a paper doll at first, retired because real product
// photos are usually on a model and couldn't be cut out cleanly). The four girls are illustrations Lia made (dolls/*.webp): each one is
// cut out, the same size and lined up the same way (tank top starts at 40% of the height, feet at 98.5%),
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

  // which part of the outfit a piece is, from its category or title. Order matters:
  // "sweater dress" is a dress, "bootcut jeans" are bottoms (not boots), "denim jacket" is a top.
  slotOf(item) {
    const t = ((item && item.cat) || '') + ' ' + ((item && item.name) || '');
    if (/\b(dress(es)?|jumpsuits?|rompers?|gowns?|overalls?|playsuits?)\b(?!\s*(shirt|pants|shoes|boots))/i.test(t)) return 'dress';
    if (/\b(boot\s?cut|flare[ds]?\s*(jeans?|pants?|leg))\b/i.test(t)) return 'bottom';
    if (/\b(shoes?|boots?|booties|sneakers?|heels?|loafers?|sandals?|mules?|clogs?|flats|pumps?|trainers?|slides|slippers?|uggs?)\b/i.test(t)) return 'shoes';
    if (/\b(jackets?|cardigans?|shirts?|blouses?|sweaters?|hoodies?|tees?|t-shirts?|tops?|coats?|vests?|blazers?|camis?|tanks?|bodysuits?|corsets?|crewnecks?|pullovers?|sweatshirts?|polos?|knits?|tunics?|bras?|bralettes?|halters?|tube)\b/i.test(t)) return 'top';
    if (/\b(jeans?|denim|pants?|trousers?|skirts?|shorts|skorts?|leggings?|joggers?|cargos?|slacks|sweatpants|capris?|culottes?|bottoms?|baggy|wide[\s-]?(leg|crop)|straight[\s-]?leg|barrel)\b/i.test(t)) return 'bottom';
    if (/\b(bags?|purses?|totes?|clutch|wallets?|hats?|caps?|beanies?|belts?|scarf|scarves|sunglasses|jewelry|necklaces?|earrings?|rings?|bracelets?|socks?)\b/i.test(t)) return 'extra';
    return 'top';
  },
};
window.TrendieDoll = TrendieDoll;
