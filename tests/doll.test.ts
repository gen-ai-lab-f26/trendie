// Sorting picks into Top / Bottom / Dress / Shoes / Extra in the Dressing room (docs/app/doll.js, TrendieDoll.slotOf).
import { deepStrictEqual as assertEquals } from "node:assert";

// doll.js is a plain browser script that sets window.TrendieDoll; give it a window and load it
const win: Record<string, unknown> = {};
(globalThis as Record<string, unknown>).window = win;
await import("../docs/app/doll.js");
// deno-lint-ignore no-explicit-any
const slotOf = (name: string, cat = "") => (win.TrendieDoll as any).slotOf({ name, cat });

Deno.test("brand cut doesn't hide the garment: '… by DXL … Jeans' is a bottom (live bug, Dec 3)", () => {
  assertEquals(slotOf("True Nation by DXL Men's Rip and Repair Tapered-Fit Jeans"), "bottom");
  assertEquals(slotOf("Vintage Tee by Some Brand"), "top"); // garment before the cut still wins
  assertEquals(slotOf("Mini Dress from Zara"), "dress");
});

Deno.test("real titles from Chris's live search sort right", () => {
  const cases: [string, string][] = [
    ["Level 7 Men's Relaxed Straight Premium Denim Jeans", "bottom"],
    ["RSQ Distressed Mens Tee - Washed Black - Size: Small", "top"],
    ["Tommy Hilfiger Men's River Relaxed-fit Straight-leg Jeans", "bottom"],
    ["Denimstyles Men's Casual Plain Washed Distressed Denim Tee Grey / M(US 10/UK 14/EU 42)", "top"],
    ["Men's Novastile Rip and Repair Jeans Slashed Distressed Straight Leg Stretch Denim", "bottom"],
    ["Men's Cotton T-Shirts Short Sleeves Distressed Ripped Wash Tee Tops, Size: Medium, Blue", "top"],
    ["Washed-and-distressed T-shirt For Men", "top"],
  ];
  for (const [name, slot] of cases) assertEquals(slotOf(name), slot, name);
});

Deno.test("Lia's examples still sort the same", () => {
  assertEquals(slotOf("Logan Buckle Baggy Jean"), "bottom");
  assertEquals(slotOf("Denim & Knit Contrast Cardigan"), "top");
  assertEquals(slotOf("Knit Denim Wide Leg Pull-On Pants"), "bottom");
  assertEquals(slotOf("Sweater Dress"), "dress");
  assertEquals(slotOf("Chunky Platform Sneakers"), "shoes");
  assertEquals(slotOf("Mini Shoulder Bag"), "extra");
});
