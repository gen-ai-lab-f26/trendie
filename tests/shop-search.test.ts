// Run: deno test tests/shop-search.test.ts
// (the import map swaps the supabase client for a stub so tests run offline)
// deno test --import-map tests/import_map.json tests/shop-search.test.ts
import { deepStrictEqual as eq } from "node:assert";
(globalThis as any).__TRENDIE_TEST__ = true;
const { buildQuery, normalize } = await import("../supabase/functions/shop-search/index.ts");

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
