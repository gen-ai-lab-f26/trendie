// deno test --allow-env --import-map tests/import_map.json tests/
import { deepStrictEqual as eq } from "node:assert";
(globalThis as any).__TRENDIE_TEST__ = true;
const { sizeKind, sizeMatches, deptMismatch, stockWord, summarize } = await import("../supabase/functions/stock-check/index.ts");

Deno.test("picks the right size for the piece", () => {
  eq(sizeKind("Black leather knee-high boots"), "shoe");
  eq(sizeKind("Low-rise cargo pants"), "bottom");
  eq(sizeKind("Ribbed baby tee"), "top");
});

Deno.test("size labels match the shopper's size, strictly", () => {
  eq(sizeMatches("S", "S"), true);
  eq(sizeMatches("Small", "S"), true);
  eq(sizeMatches("XS", "S"), false);
  eq(sizeMatches("26", "26"), true);
  eq(sizeMatches("W26 L30", "26"), true);
  eq(sizeMatches("260", "26"), false);
  eq(sizeMatches("7.5", "7.5"), true);
  eq(sizeMatches("7", "7.5"), false);
});

Deno.test("department mismatch + stock words", () => {
  eq(deptMismatch("Men's straight jeans", "womens"), true);
  eq(deptMismatch("Women's straight jeans", "womens"), false);
  eq(stockWord(["In stock online"]), "in");
  eq(stockWord(["Only 2 left"]), "low");
  eq(stockWord(["Sold out"]), "out");
});

Deno.test("summary: your size status + nearby stores first", () => {
  const data = { product_results: { title: "Suede mini skirt", variants: [{ title: "Size", items: [{ name: "24" }, { name: "26", available: false }] }],
    stores: [{ name: "Online Shop", price: "$40", link: "https://a.com", details_and_offers: ["In stock online"] },
             { name: "Zara SoHo", price: "$46", link: "https://z.com", tags: ["Nearby"], details_and_offers: ["Pick up today"] }] } };
  const out = summarize(data, { dept: "womens", sizes: { top: "S", bottom: "26", shoe: "7.5" } }, "Suede mini skirt");
  eq(out.kind, "bottom");
  eq(out.your_size, { size: "26", status: "sold-out" });
  eq(out.stores[0].name, "Zara SoHo");
  eq(out.stores[0].nearby, true);
  eq(out.stores[1].stock, "in");
  eq(summarize({}, { sizes: { top: "S" } }, "tee").your_size, { size: "S", status: "not-listed" });
});
