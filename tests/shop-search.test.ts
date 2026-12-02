// (the import map swaps the supabase client for a stub so tests run offline)
// deno test --allow-env --import-map tests/import_map.json tests/
import { deepStrictEqual as eq } from "node:assert";
(globalThis as any).__TRENDIE_TEST__ = true;
const { buildQuery, normalize, nearbyResults, applyRanking, tasteNotes, deptFilter, isOnlineOnly, sizeSplit } = await import("../supabase/functions/shop-search/index.ts");

Deno.test("query mixes department, words and categories", () => {
  eq(buildQuery({ q: "brown suede mini", dept: "womens", cats: ["bottoms"] }), "women's brown suede mini bottoms");
  eq(buildQuery({ q: "  flannel  ", dept: "both" }), "flannel");
  eq(buildQuery({}), "");
});

Deno.test("results keep only usable items, under budget, no dupes", () => {
  const raw = [
    { title: "Suede Mini Skirt", extracted_price: 45.9, source: "Zara", product_link: "https://google.com/p/1", thumbnail: "https://encrypted-tbn0.gstatic.com/a" },
    { title: "Suede Mini Skirt", extracted_price: 45.9, source: "Zara", product_link: "https://google.com/p/1", thumbnail: "https://encrypted-tbn0.gstatic.com/a" },
    { title: "Pricey Skirt", extracted_price: 300, source: "Shop", product_link: "https://x.com", thumbnail: "https://img/b" },
    { title: "No Photo", extracted_price: 20, source: "Shop", product_link: "https://x.com" },
    { title: "Used Tee", extracted_price: 12, source: "from Depop", link: "https://depop.com/t", thumbnail: "https://img/c", second_hand_condition: "used" },
    { title: "Bad link", extracted_price: 12, source: "S", link: "javascript:alert(1)", thumbnail: "https://img/d" },
  ];
  const out = normalize(raw, 80);
  eq(out.map((i) => i.title), ["Suede Mini Skirt", "Used Tee"]);
  eq(out[0].price, 46);
  eq(out[1].source, "Depop");
  eq(out[1].used, true);
});

Deno.test("max 4 items per store, nearby items come first and keep their store address", () => {
  const nova = Array.from({ length: 7 }, (_, i) => ({ title: "Nova set " + i, extracted_price: 20, source: "Fashion Nova", link: "https://fn.com/" + i, thumbnail: "https://img/" + i }));
  const near = nearbyResults({
    nearby_shopping_results: [{ title: "Zara", address: "503 Broadway, New York", items: [{ title: "Zara top", extracted_price: 30, link: "https://zara.com/1", thumbnail: "https://img/z" }] }],
    shopping_results: [{ title: "Uniqlo tee", extracted_price: 15, source: "Uniqlo", link: "https://uniqlo.com/1", thumbnail: "https://img/u" }],
  });
  const out = normalize(near, 100, [nova]);
  eq(out.length, 6);
  eq(out[0], { title: "Zara top", price: 30, source: "Zara", link: "https://zara.com/1", img: "https://img/z", used: false, nearby: true, address: "503 Broadway, New York" });
  eq(out[1].nearby, true);
  eq(out.filter((i) => i.source === "Fashion Nova").length, 4);
  eq(nearbyResults({}), []);
});

Deno.test("Claude's taste scores reorder picks, attach a reason, and drop clashes", () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ title: "Item " + i, source: "S" + i, price: 20 }));
  const text = 'Sure! [' + items.map((_, i) => `{"i":${i},"score":${i === 3 ? 10 : i === 5 ? 1 : 5},"why":"w${i}"}`).join(",") + "]";
  const out = applyRanking(items, text);
  eq(out[0].title, "Item 3");
  eq(out[0].match, 10);
  eq(out[0].match_why, "w3");
  eq(out.some((x) => x.title === "Item 5"), false); // score 1 = dropped
  eq(out.length, 9);
  let threw = false; try { applyRanking(items, "no json here"); } catch { threw = true; }
  eq(threw, true);
});

Deno.test("taste notes include Pinterest DNA, saved pieces and never-wear list", () => {
  const n = tasteNotes({ dept: "womens", avoid: "neon", style_dna: { summary: "downtown 90s", colors: ["brown"], avoid: ["logos"] } }, ["Brown suede mini skirt"], "going out top");
  eq(n.includes("Pinterest style summary: downtown 90s"), true);
  eq(n.includes("- Brown suede mini skirt"), true);
  eq(n.includes("Never show: logos, neon"), true);
});

Deno.test("deptFilter drops the other department's pieces when enough are left", () => {
  const mk = (t: string) => ({ title: t });
  const mens = Array.from({ length: 8 }, (_, i) => mk(`Men's Oxford Shirt ${i}`));
  const out = deptFilter([mk("Fashion Nova Cropped Blouse"), mk("Women's Wool Coat"), mk("Plaid Pleated Skirt"), mk("Unisex Hoodie"), mk("Slim Dress Shirt"), ...mens], "mens");
  eq(out.some((x: any) => /blouse|women|skirt/i.test(x.title)), false);
  eq(out.some((x: any) => x.title === "Unisex Hoodie"), true);
  eq(out.some((x: any) => x.title === "Slim Dress Shirt"), true);
  // womens: "women's" isn't mistaken for "men's"
  const w = deptFilter([mk("Men's Chino"), ...Array.from({ length: 8 }, (_, i) => mk(`Women's Cardigan ${i}`))], "womens");
  eq(w.length, 8);
  // too few left → nothing dropped, wrong ones just go last
  const few = deptFilter([mk("Women's Blouse"), mk("Men's Tee")], "mens");
  eq(few.map((x: any) => x.title), ["Men's Tee", "Women's Blouse"]);
  eq(deptFilter([mk("Women's Blouse")], "both").length, 1);
});

Deno.test("online-only shops and marketplace sellers never count as nearby", () => {
  eq(isOnlineOnly("eBay"), true);
  eq(isOnlineOnly("eBay - so_prime_collective"), true);
  eq(isOnlineOnly("Etsy - GodzillaMarket"), true);
  eq(isOnlineOnly("Fashion Nova"), true);
  eq(isOnlineOnly("Beacon's Closet"), false);
  eq(isOnlineOnly("Zara"), false);
  // a real store with an address keeps its "Store - Neighborhood" name
  eq(isOnlineOnly("Buffalo Exchange - Williamsburg", "504 Driggs Ave"), false);
  const out = nearbyResults({
    nearby_shopping_results: [{ title: "eBay", address: "625 6th Ave", items: [{ title: "Jacket" }] }, { title: "Beacon's Closet", address: "74 Guernsey St", items: [{ title: "Coat" }] }],
    shopping_results: [{ title: "Rain jacket", source: "Etsy - GodzillaMarket" }, { title: "Mini", source: "Zara" }],
  });
  eq(out.map((x: any) => x.source), ["Beacon's Closet", "Zara"]);
});

Deno.test("same listing in different sizes becomes one pick; anything else stays separate", () => {
  const r = (title: string, source: string, price = 30, img = "https://img/a") =>
    ({ title, source, extracted_price: price, product_link: "https://p/" + encodeURIComponent(title + source), thumbnail: img });
  const out = normalize([
    r("90s Vintage Men's Rain Jacket - XL Navy Blue Nylon", "eBay"),
    r("90s Vintage Men's Rain Jacket - M Navy Blue Nylon", "eBay"),
    r("90s Vintage Men's Rain Jacket - L Navy Blue Nylon", "eBay"),
    // different color = different product, even from the same seller
    r("90s Vintage Men's Rain Jacket - M Blue & Purple Nylon", "eBay"),
    // same title + size from another store = different listing
    r("90s Vintage Men's Rain Jacket - M Navy Blue Nylon", "Etsy - GodzillaMarket"),
    // "small"/"large" alone is a design, not a size
    r("Small Logo Tee", "Uniqlo"), r("Large Logo Tee", "Uniqlo"),
    // jeans waist sizes
    r("Levi's 501 Original Jeans W32 L30", "Levi's", 70), r("Levi's 501 Original Jeans W34 L32", "Levi's", 70),
    // same size twice from the same seller = two separate listings
    r("Corduroy Jacket Size M Brown", "Depop"), r("Corduroy Jacket Size M Brown!", "Depop"),
  ]);
  const titles = out.map((x: any) => x.title + " @ " + x.source);
  eq(out.length, 8);
  const navy = out.find((x: any) => x.title.includes("XL Navy"));
  eq(navy.sizes, ["XL", "M", "L"]);
  eq(titles.includes("90s Vintage Men's Rain Jacket - M Blue & Purple Nylon @ eBay"), true);
  eq(titles.includes("90s Vintage Men's Rain Jacket - M Navy Blue Nylon @ Etsy - GodzillaMarket"), true);
  eq(titles.filter((t: string) => t.includes("Logo Tee")).length, 2);
  eq(out.find((x: any) => x.title.includes("501")).sizes, ["W32 L30", "W34 L32"]);
  eq(titles.filter((t: string) => t.includes("Corduroy")).length, 2);
  // "Men's" isn't size S
  eq(sizeSplit("Men's Wool Coat").base, null);
});
