// Trendie "stock-check": Supabase Edge Function (Deno).
// Live store stock for ONE pick, matched to the shopper: which stores carry it (price, stock notes, "nearby"),
// whether THEIR size is available (size from their profile, picked by what the piece is: top / bottom / shoe),
// and a heads-up if the piece is the other department (men's vs women's).
// Uses SerpApi's Google Immersive Product API with the token shop-search saved on each pick. 1 search per check.
// Honest limits: Google lists size availability per product (not per physical store), and stock notes are
// whatever each store tells Google ("In stock online", "Nearby", ...). The app says so.
// The SerpApi key lives ONLY here, as a Supabase secret (SERPAPI_KEY).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const clean = (s: unknown, n = 120) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, n) : "");

// Which of the shopper's sizes applies to this piece.
export function sizeKind(title: string): "shoe" | "bottom" | "top" {
  const t = title.toLowerCase();
  if (/\b(shoes?|sneakers?|boots?|heels?|loafers?|sandals?|flats|mules|clogs|slides|trainers|pumps)\b/.test(t)) return "shoe";
  if (/\b(jeans|pants|trousers|skirts?|shorts|leggings|joggers|sweatpants|cargos?|chinos|slacks)\b/.test(t)) return "bottom";
  return "top";
}

// Does a size label from Google match the shopper's size? ("S" matches "S", "Small", "S/M"; "26" matches "26", "W26", "26x30")
export function sizeMatches(label: string, mine: string): boolean {
  if (!label || !mine) return false;
  const l = label.toLowerCase().replace(/\s+/g, ""), m = mine.toLowerCase();
  const words: Record<string, string> = { xxs: "xxs", xs: "xsmall|extrasmall|xs", s: "small|s", m: "medium|m", l: "large|l", xl: "xlarge|extralarge|xl", xxl: "xxlarge|2xl|xxl" };
  if (words[m]) return l.split(/[\/,|-]/).some((part) => new RegExp(`^(${words[m]})$`).test(part));
  // numbers: exact number not glued to other digits (26 ≠ 260; W26 / 26x30 / US 7.5 ok)
  return new RegExp(`(^|[^0-9.])${m.replace(".", "\\.")}($|[^0-9.])`).test(l);
}

// The shopper's department vs the piece's title.
export function deptMismatch(title: string, dept?: string): boolean {
  const t = title.toLowerCase();
  const mens = /\bmen'?s\b|\bmale\b/.test(t) && !/\bwomen'?s\b/.test(t);
  const womens = /\bwomen'?s\b|\bladies\b/.test(t);
  return (dept === "womens" && mens) || (dept === "mens" && womens);
}

export function stockWord(texts: string[]): "in" | "low" | "out" | "unknown" {
  const all = texts.join(" ").toLowerCase();
  if (/out of stock|sold out|unavailable/.test(all)) return "out";
  if (/low stock|limited stock|only \d+ left|few left/.test(all)) return "low";
  if (/in stock|available|pick ?up today|ready today/.test(all)) return "in";
  return "unknown";
}

// Turn the immersive product response into the small, shopper-matched shape the app shows.
export function summarize(data: any, profile: any, title: string) {
  const pr = data?.product_results || {};
  const kind = sizeKind(title || pr.title || "");
  const mine = clean(profile?.sizes?.[kind], 10);
  const sizeGroup = (Array.isArray(pr.variants) ? pr.variants : []).find((v: any) => /size|waist/i.test(v?.title || ""));
  const sizes = (sizeGroup?.items || []).map((i: any) => ({ name: clean(i?.name, 20), available: i?.available !== false }));
  const mineHit = sizes.find((x: any) => sizeMatches(x.name, mine));
  const your_size = !mine ? { size: "", status: "no-size" }
    : !sizes.length ? { size: mine, status: "not-listed" }
    : !mineHit ? { size: mine, status: "not-offered" }
    : { size: mine, status: mineHit.available ? "available" : "sold-out" };
  const stores = (Array.isArray(pr.stores) ? pr.stores : []).slice(0, 8).map((st: any) => {
    const notes = [...(Array.isArray(st?.details_and_offers) ? st.details_and_offers : []), ...(Array.isArray(st?.tags) ? st.tags : [])]
      .map((x: unknown) => clean(typeof x === "string" ? x : (x as any)?.text, 60)).filter(Boolean);
    return {
      name: clean(st?.name, 40), price: clean(st?.price, 20), link: /^https:\/\//.test(st?.link || "") ? clean(st.link, 600) : "",
      nearby: notes.some((n: string) => /nearby|in store|pick ?up/i.test(n)), stock: stockWord(notes), notes: notes.slice(0, 3),
    };
  }).filter((s: any) => s.name);
  stores.sort((a: any, b: any) => Number(b.nearby) - Number(a.nearby));
  return {
    title: clean(pr.title || title, 90), kind, your_size,
    sizes: sizes.slice(0, 20), dept_warning: deptMismatch(pr.title || title, profile?.dept), stores,
  };
}

if (!(globalThis as any).__TRENDIE_TEST__) Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const auth = req.headers.get("Authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return json({ error: "Log in first" }, 401);
  const key = Deno.env.get("SERPAPI_KEY");
  if (!key) return json({ error: "Stock check isn't set up yet (missing SERPAPI_KEY)" }, 503);

  let input: any = {};
  try { input = await req.json(); } catch { /* empty */ }
  const token = typeof input.token === "string" ? input.token.slice(0, 2000) : "";
  if (!token) return json({ error: "Google didn't give a stock link for this piece. Tap it to check on the store's site." }, 400);
  const { data: profile } = await sb.from("profiles").select("dept, sizes").eq("id", user.id).maybeSingle();

  const url = new URL("https://serpapi.com/search.json");
  url.search = new URLSearchParams({ engine: "google_immersive_product", page_token: token, more_stores: "true", gl: "us", hl: "en", location: "New York,New York,United States", api_key: key }).toString();
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || data.error) return json({ error: "Stock check failed: " + clean(data.error || r.statusText, 160) }, 502);
    return json({ ...summarize(data, profile, clean(input.title, 120)), checked_at: new Date().toISOString() });
  } catch {
    return json({ error: "Stock check timed out, try again" }, 504);
  } finally {
    clearTimeout(t);
  }
});
