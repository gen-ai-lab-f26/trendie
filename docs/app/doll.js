// Trendie outfit sorting: which part of an outfit a piece is (Top / Bottom / Dress / Shoes / Extra).
// Used by the Dressing room's filters and outfit board. (This file used to also hold Lia's paper-doll /
// host girl; that was removed Dec 5, so only the sorting is left. The name TrendieDoll is kept so
// nothing else has to change.)
const TrendieDoll = {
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
