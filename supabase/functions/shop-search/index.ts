// Trendie "shop-search": Supabase Edge Function (Deno).
// Looks up REAL products (title, price, store, link, photo) via SerpApi's Google Shopping API,
// searched from New York so results lean toward NYC stores and shipping.
// The SerpApi key lives ONLY here, as a Supabase secret (SERPAPI_KEY). It never reaches the browser or GitHub.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const MAX_RESULTS = 24;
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

// Turn SerpApi's shopping_results into the small shape the app uses. Drops anything without a photo or price,
// over budget, or a 5th+ item from the same store. Pass several lists (nearby first) and they're merged in order.
export function normalize(results: any[], budget?: number, more: any[][] = []) {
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
    out.push(item);
    if (out.length >= MAX_RESULTS) break;
  }
  return out;
}

// Results from Google's "available nearby" filter. Items in the plain list are marked nearby; the
// "Stores near you" block (nearby_shopping_results) lists stores, each with the matching items they carry.
export function nearbyResults(data: any): any[] {
  const out: any[] = [];
  for (const place of Array.isArray(data?.nearby_shopping_results) ? data.nearby_shopping_results : []) {
    const items = place?.items || place?.products || place?.shopping_results || [];
    for (const it of Array.isArray(items) ? items : []) {
      out.push({ ...it, source: it?.source || place?.title, __nearby: true, __address: place?.address });
    }
  }
  for (const r of Array.isArray(data?.shopping_results) ? data.shopping_results : []) out.push({ ...r, __nearby: true });
  return out;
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
    const items = normalize(nearData ? nearbyResults(nearData) : [], budget, [onlineData?.shopping_results || []]);
    return json({ q, items, searches: [nearData, onlineData].filter(Boolean).length, searched_at: new Date().toISOString() });
  } catch (e) {
    return json({ error: "Search timed out, try again" }, 504);
  } finally {
    clearTimeout(t);
  }
});
