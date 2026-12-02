// Trendie "shop-search": Supabase Edge Function (Deno).
// Looks up REAL products (title, price, store, link, photo) via SerpApi's Google Shopping API,
// searched from New York so results lean toward NYC stores and shipping.
// Then Claude re-ranks them against the shopper's taste: their Pinterest style DNA + the pieces they ♡ saved.
// The SerpApi key (SERPAPI_KEY) and Anthropic key (ANTHROPIC_API_KEY) live ONLY here, as Supabase secrets.
// They never reach the browser or GitHub.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const MAX_RESULTS = 24;
const MAX_CANDIDATES = 40; // Claude looks at up to 40, the best 24 are shown
const MODEL = Deno.env.get("TRENDIE_MODEL") ?? "claude-sonnet-5-5";
const PER_STORE = 4; // so one brand (looking at you, Fashion Nova) can't take over the whole rack
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const clean = (s: unknown, n = 120) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, n) : "");

// Build one Google Shopping query from what the shopper typed + their department + categories.
export function buildQuery(input: { q?: string; dept?: string; cats?: string[] }): string {
  const dept = input.dept === "womens" ? "women's" : input.dept === "mens" ? "men's" : "";
  const cats = (input.cats || []).filter((c) => typeof c === "string").slice(0, 3).join(" ");
  const parts = [dept, clean(input.q, 100), cats].filter(Boolean);
  return parts.join(" ").slice(0, 160).trim();
}

// Google sometimes ignores the "men's" / "women's" in the query. Pieces clearly made for the other department
// get dropped (or moved to the back if dropping them would leave fewer than 8).
const WOMENS = /\b(women'?s?|womens|ladies|lady's|girls'?|maternity|bras?|bralette|blouses?|skirts?|bodysuits?|camisoles?|dress(?!\s*(shirt|pant|shoe|sock|boot|slack)))\b/i;
const MENS = /\b(men'?s?|mens|man's|boys'?)\b/i;
export function deptFilter(items: any[], dept?: string): any[] {
  if (dept !== "mens" && dept !== "womens") return items;
  const wrong = (t: string) => dept === "mens" ? WOMENS.test(t) && !/unisex/i.test(t) : MENS.test(t) && !WOMENS.test(t) && !/unisex/i.test(t);
  const ok = items.filter((it) => !wrong(it.title || "")), bad = items.filter((it) => wrong(it.title || ""));
  return ok.length >= 8 ? ok : [...ok, ...bad];
}

// Size words in a listing title ("- XL", "Size M", "W32 L30", "US 9"). Only used to spot the SAME listing in
// different sizes; nothing else about the title is changed or guessed.
const SIZE_RE = new RegExp(
  "\\b(?:size|sz|us|uk|eu)\\s*\\d{1,2}(?:\\.5)?\\b" +            // Size 9, US 9.5
  "|\\bw\\s?\\d{2}\\s*(?:x|\\/)?\\s*l\\s?\\d{2}\\b|\\b\\d{2}\\s?[wx]\\s?\\d{2}l?\\b" + // W32 L30, 32x30, 32W30L
  "|(?<!['\u2019])\\b(?:xxs|xs|s|m|l|xl|xxl|xxxl|[2-5]xl|[1-4]x)\\b" +                // XL, M, 2XL ("small"/"large" alone can be a design, so not these)
  "|\\b(?:size|sz)\\s*(?:x-small|small|medium|large|x-large|xx-large|extra large)\\b" +
  "|\\b(?:size|sz)\\s*[a-z0-9]{1,4}\\b",                              // Size M, sz XL
  "gi",
);
// "90s Rain Jacket - XL Navy" -> { base: "90s rain jacket navy", size: "XL" }. base is null when no size is in the title.
export function sizeSplit(title: string): { base: string | null; size: string } {
  const sizes = title.match(SIZE_RE) || [];
  if (!sizes.length) return { base: null, size: "" };
  const base = title.replace(SIZE_RE, " ").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return { base: base || null, size: sizes.map((x) => x.trim().toUpperCase().replace(/^(SIZE|SZ)\s*/, "")).join(" ") };
}

// Turn SerpApi's shopping_results into the small shape the app uses. Drops anything without a photo or price,
// over budget, or a 5th+ item from the same store. Pass several lists (nearby first) and they're merged in order.
export function normalize(results: any[], budget?: number, more: any[][] = [], max = MAX_RESULTS) {
  const out: any[] = [];
  const seen = new Set<string>();
  // same store + exactly the same title apart from the size -> one pick that lists the sizes
  const sizeTwins = new Map<string, any>();
  const perStore: Record<string, number> = {};
  for (const r of [...(results || []), ...more.flat()]) {
    const price = typeof r?.extracted_price === "number" ? r.extracted_price : NaN;
    const img = clean(r?.thumbnail || r?.serpapi_thumbnail, 600);
    const link = clean(r?.product_link || r?.link, 600);
    const title = clean(r?.title, 90);
    const source = clean(r?.source, 40).replace(/^from\s+/i, "");
    if (!title || !img || !link || !(price > 0)) continue;
    if (!/^https:\/\//.test(img) || !/^https:\/\//.test(link)) continue;
    if (budget && price > budget) continue;
    const key = (title + "|" + source).toLowerCase();
    if (seen.has(key)) continue;
    const { base, size } = sizeSplit(title);
    const twinKey = base ? (source || "").toLowerCase() + "|" + base : "";
    const twin = twinKey ? sizeTwins.get(twinKey) : null;
    // only merge when it's a different size of the same listing (same size = a separate listing, keep it)
    if (twin && size && !twin.sizes.includes(size)) {
      twin.sizes.push(size);
      seen.add(key);
      continue;
    }
    const storeKey = (source || "Online store").toLowerCase();
    if ((perStore[storeKey] || 0) >= PER_STORE) continue;
    seen.add(key);
    perStore[storeKey] = (perStore[storeKey] || 0) + 1;
    const item: any = { title, price: Math.round(price), source: source || "Online store", link, img, used: !!r?.second_hand_condition };
    if (r?.__nearby) { item.nearby = true; if (r.__address) item.address = clean(r.__address, 100); }
    // token for the live stock check (stock-check function); Google gives it on most shopping results
    const tok = r?.immersive_product_page_token || r?.page_token;
    if (typeof tok === "string" && tok.length < 2000) item.token = tok;
    if (twinKey && !twin) { item.sizes = size ? [size] : []; sizeTwins.set(twinKey, item); }
    out.push(item);
    if (out.length >= max) break;
  }
  for (const it of out) if (it.sizes && it.sizes.length < 2) delete it.sizes;
  return out;
}

// Online-only shops and marketplace sellers ("eBay - seller", "Etsy - shop"). Google's "nearby" filter still lets
// them through (eBay has an NYC office), so they never count as in a store near you.
export const ONLINE_ONLY = /\b(e-?bay|etsy|amazon|depop|poshmark|mercari|grailed|thredup|vinted|the ?real ?real|vestiaire|fashion ?nova|shein|temu|ali ?express|asos|revolve|ssense|farfetch|lulus|princess ?polly|boohoo|pretty ?little ?thing|dhgate|wish\.com|lyst|stockx|goat|whatnot|tradesy|rebag|kidizen|curtsy)\b/i;
// A "Shop - seller" name with no store address is a marketplace listing too.
export const isOnlineOnly = (source: string, address?: string) => ONLINE_ONLY.test(source) || (!address && /\s[-–]\s/.test(source));

// Results from Google's "available nearby" filter. Items in the plain list are marked nearby; the
// "Stores near you" block (nearby_shopping_results) lists stores, each with the matching items they carry.
export function nearbyResults(data: any): any[] {
  const out: any[] = [];
  for (const place of Array.isArray(data?.nearby_shopping_results) ? data.nearby_shopping_results : []) {
    const items = place?.items || place?.products || place?.shopping_results || [];
    for (const it of Array.isArray(items) ? items : []) {
      const source = it?.source || place?.title;
      if (isOnlineOnly(source || "", place?.address)) continue; // shows up in the online search instead
      out.push({ ...it, source, __nearby: true, __address: place?.address });
    }
  }
  for (const r of Array.isArray(data?.shopping_results) ? data.shopping_results : []) {
    if (isOnlineOnly(r?.source || "")) continue;
    out.push({ ...r, __nearby: true });
  }
  return out;
}

// ---------- taste ranking (Claude) ----------
// What we tell Claude about the shopper. Saved = names of pieces they hearted (strongest signal).
export function tasteNotes(p: any, saved: string[], q: string): string {
  const dna = p?.style_dna || {};
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === "string").join(", ") : "");
  return [
    `Searching for: ${q}`,
    p?.dept ? `Shops: ${p.dept === "both" ? "womens + mens" : p.dept}` : "",
    dna.summary ? `Pinterest style summary: ${clean(dna.summary, 300)}` : "",
    list(dna.aesthetics) ? `Aesthetics: ${list(dna.aesthetics)}` : "",
    list(dna.colors) ? `Colors: ${list(dna.colors)}` : "",
    list(dna.key_pieces) ? `Key pieces: ${list(dna.key_pieces)}` : "",
    list(dna.silhouettes) ? `Silhouettes: ${list(dna.silhouettes)}` : "",
    list(dna.fabrics) ? `Fabrics: ${list(dna.fabrics)}` : "",
    saved.length ? `Pieces they saved (hearted) in this app:\n- ${saved.join("\n- ")}` : "",
    [list(dna.avoid), clean(p?.avoid, 200)].filter(Boolean).length ? `Never show: ${[list(dna.avoid), clean(p?.avoid, 200)].filter(Boolean).join(", ")}` : "",
  ].filter(Boolean).join("\n");
}

export const RANK_SYSTEM = `You are Trendie's personal shopper. You get a shopper's taste (from their Pinterest board and the pieces they saved) and a numbered list of real products.
Score EVERY product 0-10 for how well it fits THIS shopper's taste and their search:
10 = exactly their style, 7 = good fit, 4 = generic/meh, 0 = clashes with their taste, matches something they never wear, or is the wrong department.
Weigh the saved pieces most, then the Pinterest style, then the search words.
Reply with ONLY a JSON array, one object per product, like [{"i":0,"score":8,"why":"brown suede like your saved mini"}].
"why" is max 8 words, casual, talks to the shopper ("your", "you"), and names the specific thing that matches.`;

// Apply Claude's scores: best first, keep each item's match score + reason. Items Claude skipped go last.
// Low scorers (2 or less) are dropped as long as at least 8 picks remain.
export function applyRanking(items: any[], text: string, max = MAX_RESULTS) {
  const start = text.indexOf("["), end = text.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("no JSON array");
  const arr = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(arr)) throw new Error("not an array");
  const by = new Map<number, any>();
  for (const r of arr) if (Number.isInteger(r?.i) && r.i >= 0 && r.i < items.length && typeof r.score === "number") by.set(r.i, r);
  let ranked = items.map((it, i) => {
    const r = by.get(i);
    return r ? { ...it, match: Math.max(0, Math.min(10, Math.round(r.score))), match_why: clean(r.why, 70) } : { ...it };
  });
  ranked = ranked.map((it, i) => ({ it, i })).sort((a, b) => (b.it.match ?? -1) - (a.it.match ?? -1) || a.i - b.i).map((x) => x.it);
  const good = ranked.filter((it) => it.match === undefined || it.match > 2);
  return (good.length >= 8 ? good : ranked).slice(0, max);
}

async function rankWithClaude(items: any[], notes: string, key: string): Promise<any[]> {
  const list = items.map((it, i) => `${i}. ${it.title} | ${it.source} | $${it.price}${it.nearby ? " | in a store nearby" : ""}${it.used ? " | secondhand" : ""}`).join("\n");
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctl.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        system: RANK_SYSTEM,
        messages: [{ role: "user", content: `Shopper:\n${notes}\n\nProducts:\n${list}\n\nScore every product as the JSON array.` }],
      }),
    });
    const out = await r.json();
    if (!r.ok) throw new Error(out?.error?.message || r.statusText);
    return applyRanking(items, (out.content || []).map((c: { text?: string }) => c.text || "").join(""));
  } finally {
    clearTimeout(t);
  }
}

// (tests set __TRENDIE_TEST__ so importing this file doesn't start a server)
if (!(globalThis as any).__TRENDIE_TEST__) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // only signed-in Trendie users can spend searches
  const auth = req.headers.get("Authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: "Log in first" }, 401);

  const key = Deno.env.get("SERPAPI_KEY");
  if (!key) return json({ error: "Live search isn't set up yet (missing SERPAPI_KEY)" }, 503);

  let input: any = {};
  try { input = await req.json(); } catch { /* empty body */ }
  const q = buildQuery(input);
  if (!q) return json({ error: "Tell me what you're looking for" }, 400);
  const budget = Number(input.budget) > 0 ? Number(input.budget) : undefined;

  // where = ["in-person", "online"] from the search page. In person = Google's "available nearby" filter
  // (a 2nd SerpApi search); online = the normal search. Both picked = 2 searches, run at the same time.
  const where: string[] = Array.isArray(input.where) && input.where.length ? input.where : ["online"];
  const wantNear = where.includes("in-person"), wantOnline = where.includes("online") || !wantNear;
  const serp = async (extra: Record<string, string>, signal: AbortSignal) => {
    const url = new URL("https://serpapi.com/search.json");
    url.search = new URLSearchParams({
      engine: "google_shopping", q, location: "New York,New York,United States", gl: "us", hl: "en", api_key: key, ...extra,
    }).toString();
    const r = await fetch(url, { signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error) throw new Error(clean(data.error || r.statusText, 160) || "unknown error");
    return data;
  };

  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const [near, online] = await Promise.allSettled([
      wantNear ? serp({ tbs: "mr:1,local_avail:1" }, ctl.signal) : Promise.resolve(null),
      wantOnline ? serp({}, ctl.signal) : Promise.resolve(null),
    ]);
    const nearData = near.status === "fulfilled" ? near.value : null;
    const onlineData = online.status === "fulfilled" ? online.value : null;
    if (!nearData && !onlineData) {
      const why = [near, online].map((x: any) => x.status === "rejected" ? x.reason?.message : "").filter(Boolean)[0];
      return json({ error: "Search failed: " + (why || "no results") }, 502);
    }
    const candidates = deptFilter(normalize(nearData ? nearbyResults(nearData) : [], budget, [onlineData?.shopping_results || []], MAX_CANDIDATES + 10), input.dept).slice(0, MAX_CANDIDATES);

    // re-rank by taste. If there's no taste yet, no Claude key, or Claude fails, keep Google's order.
    let items = candidates.slice(0, MAX_RESULTS), ranked = false, rank_error = "";
    const saved = (Array.isArray(input.saved) ? input.saved : []).map((x: unknown) => clean(x, 90)).filter(Boolean).slice(0, 25);
    const { data: profile } = await sb.from("profiles").select("dept, avoid, style_dna").eq("id", user.id).maybeSingle();
    const claudeKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (claudeKey && candidates.length > 1 && (profile?.style_dna || saved.length)) {
      try { items = await rankWithClaude(candidates, tasteNotes(profile, saved, q), claudeKey); ranked = true; }
      catch (e) { rank_error = String((e as Error)?.message || e).slice(0, 120); }
    }
    return json({ q, items, ranked, rank_error: rank_error || undefined, searches: [nearData, onlineData].filter(Boolean).length, searched_at: new Date().toISOString() });
  } catch (e) {
    return json({ error: "Search timed out, try again" }, 504);
  } finally {
    clearTimeout(t);
  }
});
// Trendie "shop-search": Supabase Edge Function (Deno).
// Looks up REAL products (title, price, store, link, photo) via SerpApi's Google Shopping API,
// searched from New York so results lean toward NYC stores and shipping.
// Then Claude re-ranks them against the shopper's taste: their Pinterest style DNA + the pieces they ♡ saved.
// The SerpApi key (SERPAPI_KEY) and Anthropic key (ANTHROPIC_API_KEY) live ONLY here, as Supabase secrets.
// They never reach the browser or GitHub.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const MAX_RESULTS = 24;
const MAX_CANDIDATES = 40; // Claude looks at up to 40, the best 24 are shown
const MODEL = Deno.env.get("TRENDIE_MODEL") ?? "claude-sonnet-5-5";
const PER_STORE = 4; // so one brand (looking at you, Fashion Nova) can't take over the whole rack
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const clean = (s: unknown, n = 120) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, n) : "");

// Build one Google Shopping query from what the shopper typed + their department + categories.
export function buildQuery(input: { q?: string; dept?: string; cats?: string[] }): string {
  const dept = input.dept === "womens" ? "women's" : input.dept === "mens" ? "men's" : "";
  const cats = (input.cats || []).filter((c) => typeof c === "string").slice(0, 3).join(" ");
  const parts = [dept, clean(input.q, 100), cats].filter(Boolean);
  return parts.join(" ").slice(0, 160).trim();
}

// Google sometimes ignores the "men's" / "women's" in the query. Pieces clearly made for the other department
// get dropped (or moved to the back if dropping them would leave fewer than 8).
const WOMENS = /\b(women'?s?|womens|ladies|lady's|girls'?|maternity|bras?|bralette|blouses?|skirts?|bodysuits?|camisoles?|dress(?!\s*(shirt|pant|shoe|sock|boot|slack)))\b/i;
const MENS = /\b(men'?s?|mens|man's|boys'?)\b/i;
export function deptFilter(items: any[], dept?: string): any[] {
  if (dept !== "mens" && dept !== "womens") return items;
  const wrong = (t: string) => dept === "mens" ? WOMENS.test(t) && !/unisex/i.test(t) : MENS.test(t) && !WOMENS.test(t) && !/unisex/i.test(t);
  const ok = items.filter((it) => !wrong(it.title || "")), bad = items.filter((it) => wrong(it.title || ""));
  return ok.length >= 8 ? ok : [...ok, ...bad];
}

// Turn SerpApi's shopping_results into the small shape the app uses. Drops anything without a photo or price,
// over budget, or a 5th+ item from the same store. Pass several lists (nearby first) and they're merged in order.
export function normalize(results: any[], budget?: number, more: any[][] = [], max = MAX_RESULTS) {
  const out: any[] = [];
  const seen = new Set<string>();
  const perStore: Record<string, number> = {};
  for (const r of [...(results || []), ...more.flat()]) {
    const price = typeof r?.extracted_price === "number" ? r.extracted_price : NaN;
    const img = clean(r?.thumbnail || r?.serpapi_thumbnail, 600);
    const link = clean(r?.product_link || r?.link, 600);
    const title = clean(r?.title, 90);
    const source = clean(r?.source, 40).replace(/^from\s+/i, "");
    if (!title || !img || !link || !(price > 0)) continue;
    if (!/^https:\/\//.test(img) || !/^https:\/\//.test(link)) continue;
    if (budget && price > budget) continue;
    const key = (title + "|" + source).toLowerCase();
    if (seen.has(key)) continue;
    const storeKey = (source || "Online store").toLowerCase();
    if ((perStore[storeKey] || 0) >= PER_STORE) continue;
    seen.add(key);
    perStore[storeKey] = (perStore[storeKey] || 0) + 1;
    const item: any = { title, price: Math.round(price), source: source || "Online store", link, img, used: !!r?.second_hand_condition };
    if (r?.__nearby) { item.nearby = true; if (r.__address) item.address = clean(r.__address, 100); }
    // token for the live stock check (stock-check function); Google gives it on most shopping results
    const tok = r?.immersive_product_page_token || r?.page_token;
    if (typeof tok === "string" && tok.length < 2000) item.token = tok;
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}

// Online-only shops and marketplace sellers ("eBay - seller", "Etsy - shop"). Google's "nearby" filter still lets
// them through (eBay has an NYC office), so they never count as in a store near you.
export const ONLINE_ONLY = /\b(e-?bay|etsy|amazon|depop|poshmark|mercari|grailed|thredup|vinted|the ?real ?real|vestiaire|fashion ?nova|shein|temu|ali ?express|asos|revolve|ssense|farfetch|lulus|princess ?polly|boohoo|pretty ?little ?thing|dhgate|wish\.com|lyst|stockx|goat|whatnot|tradesy|rebag|kidizen|curtsy)\b/i;
// A "Shop - seller" name with no store address is a marketplace listing too.
export const isOnlineOnly = (source: string, address?: string) => ONLINE_ONLY.test(source) || (!address && /\s[-–]\s/.test(source));

// Results from Google's "available nearby" filter. Items in the plain list are marked nearby; the
// "Stores near you" block (nearby_shopping_results) lists stores, each with the matching items they carry.
export function nearbyResults(data: any): any[] {
  const out: any[] = [];
  for (const place of Array.isArray(data?.nearby_shopping_results) ? data.nearby_shopping_results : []) {
    const items = place?.items || place?.products || place?.shopping_results || [];
    for (const it of Array.isArray(items) ? items : []) {
      const source = it?.source || place?.title;
      if (isOnlineOnly(source || "", place?.address)) continue; // shows up in the online search instead
      out.push({ ...it, source, __nearby: true, __address: place?.address });
    }
  }
  for (const r of Array.isArray(data?.shopping_results) ? data.shopping_results : []) {
    if (isOnlineOnly(r?.source || "")) continue;
    out.push({ ...r, __nearby: true });
  }
  return out;
}

// ---------- taste ranking (Claude) ----------
// What we tell Claude about the shopper. Saved = names of pieces they hearted (strongest signal).
export function tasteNotes(p: any, saved: string[], q: string): string {
  const dna = p?.style_dna || {};
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((v) => typeof v === "string").join(", ") : "");
  return [
    `Searching for: ${q}`,
    p?.dept ? `Shops: ${p.dept === "both" ? "womens + mens" : p.dept}` : "",
    dna.summary ? `Pinterest style summary: ${clean(dna.summary, 300)}` : "",
    list(dna.aesthetics) ? `Aesthetics: ${list(dna.aesthetics)}` : "",
    list(dna.colors) ? `Colors: ${list(dna.colors)}` : "",
    list(dna.key_pieces) ? `Key pieces: ${list(dna.key_pieces)}` : "",
    list(dna.silhouettes) ? `Silhouettes: ${list(dna.silhouettes)}` : "",
    list(dna.fabrics) ? `Fabrics: ${list(dna.fabrics)}` : "",
    saved.length ? `Pieces they saved (hearted) in this app:\n- ${saved.join("\n- ")}` : "",
    [list(dna.avoid), clean(p?.avoid, 200)].filter(Boolean).length ? `Never show: ${[list(dna.avoid), clean(p?.avoid, 200)].filter(Boolean).join(", ")}` : "",
  ].filter(Boolean).join("\n");
}

export const RANK_SYSTEM = `You are Trendie's personal shopper. You get a shopper's taste (from their Pinterest board and the pieces they saved) and a numbered list of real products.
Score EVERY product 0-10 for how well it fits THIS shopper's taste and their search:
10 = exactly their style, 7 = good fit, 4 = generic/meh, 0 = clashes with their taste, matches something they never wear, or is the wrong department.
Weigh the saved pieces most, then the Pinterest style, then the search words.
Reply with ONLY a JSON array, one object per product, like [{"i":0,"score":8,"why":"brown suede like your saved mini"}].
"why" is max 8 words, casual, talks to the shopper ("your", "you"), and names the specific thing that matches.`;

// Apply Claude's scores: best first, keep each item's match score + reason. Items Claude skipped go last.
// Low scorers (2 or less) are dropped as long as at least 8 picks remain.
export function applyRanking(items: any[], text: string, max = MAX_RESULTS) {
  const start = text.indexOf("["), end = text.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("no JSON array");
  const arr = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(arr)) throw new Error("not an array");
  const by = new Map<number, any>();
  for (const r of arr) if (Number.isInteger(r?.i) && r.i >= 0 && r.i < items.length && typeof r.score === "number") by.set(r.i, r);
  let ranked = items.map((it, i) => {
    const r = by.get(i);
    return r ? { ...it, match: Math.max(0, Math.min(10, Math.round(r.score))), match_why: clean(r.why, 70) } : { ...it };
  });
  ranked = ranked.map((it, i) => ({ it, i })).sort((a, b) => (b.it.match ?? -1) - (a.it.match ?? -1) || a.i - b.i).map((x) => x.it);
  const good = ranked.filter((it) => it.match === undefined || it.match > 2);
  return (good.length >= 8 ? good : ranked).slice(0, max);
}

async function rankWithClaude(items: any[], notes: string, key: string): Promise<any[]> {
  const list = items.map((it, i) => `${i}. ${it.title} | ${it.source} | $${it.price}${it.nearby ? " | in a store nearby" : ""}${it.used ? " | secondhand" : ""}`).join("\n");
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctl.signal,
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        system: RANK_SYSTEM,
        messages: [{ role: "user", content: `Shopper:\n${notes}\n\nProducts:\n${list}\n\nScore every product as the JSON array.` }],
      }),
    });
    const out = await r.json();
    if (!r.ok) throw new Error(out?.error?.message || r.statusText);
    return applyRanking(items, (out.content || []).map((c: { text?: string }) => c.text || "").join(""));
  } finally {
    clearTimeout(t);
  }
}

// (tests set __TRENDIE_TEST__ so importing this file doesn't start a server)
if (!(globalThis as any).__TRENDIE_TEST__) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // only signed-in Trendie users can spend searches
  const auth = req.headers.get("Authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: "Log in first" }, 401);

  const key = Deno.env.get("SERPAPI_KEY");
  if (!key) return json({ error: "Live search isn't set up yet (missing SERPAPI_KEY)" }, 503);

  let input: any = {};
  try { input = await req.json(); } catch { /* empty body */ }
  const q = buildQuery(input);
  if (!q) return json({ error: "Tell me what you're looking for" }, 400);
  const budget = Number(input.budget) > 0 ? Number(input.budget) : undefined;

  // where = ["in-person", "online"] from the search page. In person = Google's "available nearby" filter
  // (a 2nd SerpApi search); online = the normal search. Both picked = 2 searches, run at the same time.
  const where: string[] = Array.isArray(input.where) && input.where.length ? input.where : ["online"];
  const wantNear = where.includes("in-person"), wantOnline = where.includes("online") || !wantNear;
  const serp = async (extra: Record<string, string>, signal: AbortSignal) => {
    const url = new URL("https://serpapi.com/search.json");
    url.search = new URLSearchParams({
      engine: "google_shopping", q, location: "New York,New York,United States", gl: "us", hl: "en", api_key: key, ...extra,
    }).toString();
    const r = await fetch(url, { signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error) throw new Error(clean(data.error || r.statusText, 160) || "unknown error");
    return data;
  };

  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const [near, online] = await Promise.allSettled([
      wantNear ? serp({ tbs: "mr:1,local_avail:1" }, ctl.signal) : Promise.resolve(null),
      wantOnline ? serp({}, ctl.signal) : Promise.resolve(null),
    ]);
    const nearData = near.status === "fulfilled" ? near.value : null;
    const onlineData = online.status === "fulfilled" ? online.value : null;
    if (!nearData && !onlineData) {
      const why = [near, online].map((x: any) => x.status === "rejected" ? x.reason?.message : "").filter(Boolean)[0];
      return json({ error: "Search failed: " + (why || "no results") }, 502);
    }
    const candidates = deptFilter(normalize(nearData ? nearbyResults(nearData) : [], budget, [onlineData?.shopping_results || []], MAX_CANDIDATES + 10), input.dept).slice(0, MAX_CANDIDATES);

    // re-rank by taste. If there's no taste yet, no Claude key, or Claude fails, keep Google's order.
    let items = candidates.slice(0, MAX_RESULTS), ranked = false, rank_error = "";
    const saved = (Array.isArray(input.saved) ? input.saved : []).map((x: unknown) => clean(x, 90)).filter(Boolean).slice(0, 25);
    const { data: profile } = await sb.from("profiles").select("dept, avoid, style_dna").eq("id", user.id).maybeSingle();
    const claudeKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (claudeKey && candidates.length > 1 && (profile?.style_dna || saved.length)) {
      try { items = await rankWithClaude(candidates, tasteNotes(profile, saved, q), claudeKey); ranked = true; }
      catch (e) { rank_error = String((e as Error)?.message || e).slice(0, 120); }
    }
    return json({ q, items, ranked, rank_error: rank_error || undefined, searches: [nearData, onlineData].filter(Boolean).length, searched_at: new Date().toISOString() });
  } catch (e) {
    return json({ error: "Search timed out, try again" }, 504);
  } finally {
    clearTimeout(t);
  }
});
