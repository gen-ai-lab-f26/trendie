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

  // which part of the outfit a piece is. Product titles usually end with the actual garment
  // ("Knit Denim Wide Leg Pull-On Pants", "Denim & Knit Contrast Cardigan", "Sweater Dress"), so we take
  // the LAST garment word in the title. Words like denim/knit/baggy only count if nothing clearer is there.
  // The search category is a last resort: one search can mix tops and jeans, so it can't be trusted per item.
  slotOf(item) {
    const name = ((item && item.name) || '').split(/\s[|\u2013\u2014-]\s|\s(?:by|from|with)\s/i)[0];
    const W = [
      ['bottom', /^(boot\s?cut|flare[ds]?)$/],
      ['dress',  /^(dress(es)?|jumpsuits?|rompers?|gowns?|overalls?|playsuits?|sundress(es)?)$/],
      ['shoes',  /^(shoes?|boots?|booties|sneakers?|heels?|loafers?|sandals?|mules?|clogs?|flats|pumps?|trainers?|slides|slippers?|uggs?)$/],
      ['top',    /^(jackets?|cardigans?|shirts?|blouses?|sweaters?|hoodies?|tees?|t-shirts?|tops?|coats?|vests?|blazers?|camis?|camisoles?|tanks?|bodysuits?|corsets?|crewnecks?|pullovers?|sweatshirts?|polos?|tunics?|bralettes?|halters?|shackets?|parkas?|puffers?|windbreakers?|turtlenecks?)$/],
      ['bottom', /^(jeans?|pants?|trousers?|skirts?|shorts|skorts?|leggings?|joggers?|cargos?|slacks|sweatpants|capris?|culottes?|bottoms?|jeggings?)$/],
      ['extra',  /^(bags?|purses?|totes?|clutch(es)?|wallets?|hats?|caps?|beanies?|belts?|scarf|scarves|sunglasses|jewelry|necklaces?|earrings?|rings?|bracelets?|socks?|backpacks?)$/],
    ];
    const WEAK = [['bottom', /^(denim|baggy|barrel|wide|straight|bootleg)$/], ['top', /^(knit|tube|crop|cropped)$/]];
    const find = (text, list) => {
      let hit = null;
      for (const w of text.toLowerCase().match(/[a-z]+(?:[\s-]?cut)?|t-shirts?/g) || []) {
        for (const [slot, re] of list) if (re.test(w)) { hit = slot; break; }
      }
      return hit;
    };
    // The cut above drops a brand after " by / from / with", but sometimes the garment word comes after it too
    // ("True Nation by DXL Men's … Jeans"): then look at the whole title before guessing (Chris, Dec 3).
    const full = (item && item.name) || '';
    return find(name, W) || find(full, W) || find(name, WEAK) || find(full, WEAK) || find((item && item.cat) || '', W) || 'top';
  },
};
window.TrendieDoll = TrendieDoll;
