// SAMPLE catalog so the flow works end to end while we hook up a live product search.
// Store names and neighborhoods are real NYC spots; the items and prices are placeholders, NOT live stock.
// Swap TrendieCatalog.search() for a real API call later; results.html only needs the same item shape.
const TrendieCatalog = (() => {
  const S = (name, hood, kind) => ({ name, hood, kind });
  const stores = {
    zara: S('Zara', 'SoHo', 'big'),
    aritzia: S('Aritzia', 'SoHo', 'big'),
    reformation: S('Reformation', 'SoHo', 'big'),
    brandy: S('Brandy Melville', 'SoHo', 'big'),
    uo: S('Urban Outfitters', 'SoHo', 'big'),
    beacons: S("Beacon's Closet", 'Williamsburg', 'resale'),
    buffalo: S('Buffalo Exchange', 'East Village', 'resale'),
    ltrain: S('L Train Vintage', 'East Village', 'resale'),
    awoke: S('Awoke Vintage', 'Williamsburg', 'resale'),
    depop: S('Depop', 'Online', 'resale'),
    abercrombie: S('Abercrombie & Fitch', 'SoHo', 'big'),
    stussy: S('Stüssy', 'SoHo', 'boutique'),
    dolls: S('Dolls Kill', 'Online', 'boutique'),
  };
  // i(store, name, cat, price, dept, tags, emoji, color)
  const I = (s, name, cat, price, dept, tags, emoji, color) => ({ store: stores[s], name, cat, price, dept, tags, emoji, color });
  const items = [
    I('zara', 'Faux suede mini skirt', 'bottoms', 46, 'womens', ['suede', 'brown', 'mini', 'skirt', '90s', 'going-out', 'date', 'fall'], '🟫', '#c79a7a'),
    I('aritzia', 'Fitted ribbed baby tee', 'tops', 38, 'womens', ['tee', 'baby', 'ribbed', '90s', 'y2k', 'minimal', 'everyday', 'class'], '👕', '#f2c4d6'),
    I('reformation', 'Satin slip midi dress', 'dresses', 148, 'womens', ['slip', 'satin', 'dress', '90s', 'date', 'event', 'going-out', 'minimal'], '👗', '#e9d6c4'),
    I('brandy', 'Plaid pleated mini', 'bottoms', 32, 'womens', ['plaid', 'pleated', 'mini', 'skirt', 'preppy', '90s', 'clueless', 'class'], '🟥', '#d9a1b6'),
    I('uo', 'Cropped cardigan', 'tops', 54, 'womens', ['cardigan', 'cropped', 'knit', 'preppy', '90s', 'class', 'fall', 'layers', 'cozy'], '🧶', '#f5b8d2'),
    I('beacons', 'Vintage leather blazer', 'outerwear', 65, 'both', ['leather', 'blazer', 'vintage', 'black', 'downtown', 'going-out', '90s', 'thrift'], '🧥', '#3a2a26'),
    I('buffalo', 'Levi’s 501 straight jeans', 'bottoms', 40, 'both', ['denim', 'jeans', 'levis', 'straight', 'vintage', '90s', 'everyday', 'thrift', 'class'], '👖', '#8aa3c2'),
    I('ltrain', 'Oversized flannel shirt', 'tops', 22, 'both', ['flannel', 'plaid', 'oversized', 'grunge', '90s', 'vintage', 'everyday', 'thrift', 'cozy', 'fall'], '🟩', '#9a6b5a'),
    I('awoke', 'Black mesh going-out top', 'tops', 34, 'womens', ['mesh', 'black', 'going-out', 'y2k', 'downtown', 'top', 'vintage'], '🖤', '#2a1d22'),
    I('zara', 'Black square-toe boots', 'shoes', 79, 'womens', ['boots', 'black', 'square-toe', 'downtown', 'going-out', 'fall'], '👢', '#241a1e'),
    I('aritzia', 'Wool-blend long coat', 'outerwear', 198, 'womens', ['coat', 'wool', 'camel', 'minimal', 'work', 'fall', 'winter', 'layers'], '🧥', '#c8a27c'),
    I('reformation', 'Mini shoulder bag', 'bags', 98, 'womens', ['bag', 'shoulder', 'mini', '90s', 'baguette', 'going-out', 'date'], '👛', '#b4573f'),
    I('depop', 'Y2K butterfly baby tee', 'tops', 18, 'womens', ['y2k', 'baby', 'tee', 'butterfly', 'thrift', 'vintage'], '🦋', '#f9d4e4'),
    I('abercrombie', 'Mid-rise baggy jeans', 'bottoms', 90, 'both', ['denim', 'jeans', 'baggy', '90s', 'everyday', 'class', 'streetwear'], '👖', '#6f8fb3'),
    I('stussy', 'Logo crewneck sweatshirt', 'tops', 120, 'both', ['sweatshirt', 'crewneck', 'streetwear', 'sporty', 'cozy', 'everyday'], '🧢', '#d0d0c8'),
    I('uo', 'Platform Mary Janes', 'shoes', 65, 'womens', ['mary-janes', 'platform', 'shoes', '90s', 'y2k', 'preppy', 'class', 'date'], '👞', '#3b2329'),
    I('dolls', 'Fuzzy leopard shrug', 'outerwear', 48, 'womens', ['leopard', 'fuzzy', 'shrug', 'going-out', 'y2k', 'downtown'], '🐆', '#c49a5a'),
    I('beacons', 'Vintage Ralph Lauren knit vest', 'tops', 28, 'both', ['vest', 'knit', 'preppy', 'vintage', 'ralph', 'class', 'layers', 'thrift'], '🎾', '#e5dcc6'),
    I('buffalo', 'Brown corduroy trousers', 'bottoms', 26, 'mens', ['corduroy', 'brown', 'trousers', 'vintage', '90s', 'class', 'fall', 'thrift'], '🟫', '#8a5a3c'),
    I('stussy', 'Nylon track jacket', 'outerwear', 140, 'mens', ['track', 'jacket', 'nylon', 'sporty', 'streetwear', 'everyday'], '🧥', '#2f4a6b'),
  ];
  // which neighborhoods are a short walk/train from each other (rough, for sorting only)
  const near = {
    'Washington Sq / NYU': ['SoHo', 'East Village', 'West Village'],
    'SoHo': ['SoHo', 'Washington Sq / NYU', 'West Village'],
    'East Village': ['East Village', 'Washington Sq / NYU', 'Lower East Side'],
    'West Village': ['West Village', 'SoHo', 'Washington Sq / NYU'],
    'Lower East Side': ['Lower East Side', 'East Village', 'SoHo'],
    'Williamsburg': ['Williamsburg', 'East Village', 'Lower East Side'],
    'Upper East Side': ['Midtown', 'SoHo'],
    'Midtown': ['Midtown', 'SoHo'],
  };
  const STOP = ['for', 'the', 'and', 'with', 'something', 'some', 'want', 'need', 'looking', 'under', 'like'];
  const words = (s) => (s || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.includes(w));

  function search(profile, q) {
    const qWords = words(q.q).concat(q.occasion || []);
    const likeWords = profile.styles || [];
    // saved style DNA from their Pinterest (read once at signup)
    const dna = profile.style_dna || {};
    const dnaWords = [...(dna.search_keywords || []), ...(dna.key_pieces || []), ...(dna.colors || []), ...(dna.aesthetics || [])]
      .flatMap(words);
    const avoid = words(profile.avoid).concat((dna.avoid || []).flatMap(words));
    const budget = q.budget || profile.budget || Infinity;
    const close = near[profile.hood] || [];
    const wantShops = profile.shops || [];

    return items
      .filter(it => !q.cats?.length || q.cats.includes(it.cat))
      .filter(it => it.price <= budget)
      .filter(it => profile.dept === 'both' || it.dept === 'both' || it.dept === profile.dept)
      .filter(it => !it.tags.some(t => avoid.includes(t)))
      .filter(it => {
        const online = it.store.hood === 'Online';
        return (online && q.where.includes('online')) || (!online && q.where.includes('in-person') && profile.nyc);
      })
      .map(it => {
        // exact word or plural; partial only for long words ("jean" ~ "jeans", but "for" != "platform", "mini" != "minimal")
        const near = (t, w) => t === w || t + 's' === w || w + 's' === t ||
          (t.length >= 5 && w.length >= 5 && (t.startsWith(w) || w.startsWith(t)));
        const hitQ = it.tags.filter(t => qWords.some(w => near(t, w)));
        const hitStyle = it.tags.filter(t => likeWords.includes(t));
        const hitDna = it.tags.filter(t => dnaWords.includes(t));
        let score = hitQ.length * 3 + hitStyle.length * 2 + hitDna.length * 2;
        if (wantShops.includes(it.store.kind)) score += 1;
        const nearIdx = close.indexOf(it.store.hood);
        if (nearIdx >= 0) score += 2 - nearIdx * 0.5;
        const why = [];
        if (hitQ.length) why.push('matches “' + hitQ.slice(0, 3).join(', ') + '”');
        if (hitStyle.length) why.push('your ' + hitStyle.slice(0, 2).join(' + ') + ' taste');
        if (hitDna.length) why.push('on your Pinterest: ' + hitDna.slice(0, 2).join(', '));
        if (nearIdx >= 0) why.push('close to you in ' + it.store.hood);
        return { ...it, score, why: why.join(' · ') || 'in your size + budget' };
      })
      .sort((a, b) => b.score - a.score || a.price - b.price);
  }
  return { search, items, words };
})();
