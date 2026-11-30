// copy of the pure helpers from supabase/functions/style-dna/index.ts (kept in sync by hand: update both if you change them)
const MAX_BOARD_PINS = 10;
// ---------- Pinterest helpers (pure, unit-tested in tests/style-dna.test.mjs) ----------
export function boardToRss(board: string): string | null {
  try {
    const u = new URL(board.trim());
    if (!/(^|\.)pinterest\.[a-z.]+$/i.test(u.hostname)) return null; // pin.it short links can't be turned into RSS
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null; // need /username/board/
    const [user, slug] = parts;
    if (["pin", "search", "ideas"].includes(user)) return null;
    return `https://www.pinterest.com/${user}/${slug.replace(/\.rss$/, "")}.rss`;
  } catch { return null; }
}

export function imagesFromRss(xml: string, max = MAX_BOARD_PINS): string[] {
  const found = new Set<string>();
  const re = /https:\/\/i\.pinimg\.com\/[^"'\s<>)]+?\.(?:jpe?g|png|webp)/gi;
  for (const m of xml.matchAll(re)) {
    // bump thumbnails up to a size Claude can actually see
    found.add(m[0].replace(/\/(?:\d+x\d*|originals)\//, "/564x/"));
    if (found.size >= max) break;
  }
  return [...found];
}

export function parseDna(text: string) {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Model did not return JSON");
  const raw = JSON.parse(text.slice(start, end + 1));
  const list = (v: unknown, n = 8) =>
    Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim().toLowerCase().slice(0, 40)).slice(0, n) : [];
  const dna = {
    summary: typeof raw.summary === "string" ? raw.summary.trim().slice(0, 280) : "",
    aesthetics: list(raw.aesthetics, 5),
    colors: list(raw.colors, 6),
    silhouettes: list(raw.silhouettes, 6),
    fabrics: list(raw.fabrics, 5),
    key_pieces: list(raw.key_pieces, 8),
    stores_vibe: list(raw.stores_vibe, 6),
    avoid: list(raw.avoid, 6),
    search_keywords: list(raw.search_keywords, 15),
  };
  if (!dna.summary && dna.search_keywords.length === 0) throw new Error("Empty style DNA");
  return dna;
}

