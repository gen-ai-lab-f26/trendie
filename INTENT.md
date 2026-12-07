# INTENT.md: Trendie

*A 90s, Win98-styled shopping app for NYC students: it reads your Pinterest once, then finds real pieces you can buy this week, in a store near you or online, ranked by how much they look like you.*

**Team:** Lia Kostas, Chris Volpe · **Status:** rewritten Wed Dec 2 to match the app as built (first draft was Nov 24); updated Sat Dec 5 for the one-page Shop and Mon Dec 7 for the tester fixes, Bag tab and route

---

## 1. Who we're building for
**Bhoomika**, a 19–20-year-old NYU student who's newish to the city. She wants to be on trend and in the know, but still authentically herself and a little niche. For her and her friends, standing out *is* how you fit in. She's a real person we can reach and test with.

## 2. Her workflow today → with Trendie
**Today:** her inspiration and her shopping live in different places, and she connects the dots herself.
- Finds looks on **TikTok and Pinterest** (her "sources of truth").
- Shops the big **SoHo stores like Zara** because they have the most options.
- Falls back on **Depop** when money or time is tight.
- Screenshots, open tabs and memory hold it all together.

**With Trendie (what's actually built):**
1. **Sign up** with her department, sizes, budget, whether she's in NYC and the neighborhood she usually shops from. No email step.
2. **Style DNA, once:** she links a public Pinterest board (or uploads 3+ pins). Claude reads it into a style profile: colors, fabrics, aesthetics, key pieces, never-wears. She sees it right after signing up and can edit it or redo it.
3. **Shop (one page):** she picks one category (Tops, Bottoms, Dresses, Outerwear, Shoes, Bags), describes it in her own words, and sets occasion (class, date, going out, internship…), max price per piece, and In person / Online. Her picks show right below.
4. **Real search:** code runs Google Shopping from New York (via SerpApi). There's one online search and one with Google's *available nearby* filter. Online-only sellers (eBay, Etsy, Depop…) never count as in person. Code drops anything with no photo or price, anything over budget, anything in the wrong department, and a 5th piece from the same store. The same listing in different sizes shows once. A **Hide stores** filter lets her drop sellers she doesn't shop (eBay is hidden by default, after our outside testers asked for it).
5. **Claude ranks:** up to 40 real products get a 0–10 "how you is this?" score against her style DNA and her ♡ saves, each with a one-line reason. Clashes are cut. If Claude fails, she still gets the real results in Google's order.
6. **Live stock in her size:** tap a pick to see which stores carry it, at what price, and whether *her* size exists.
7. **Dressing room (Lia):** her ♡ saved pieces spin on a rack. She pins them onto an outfit board as polaroids (top, bottom or dress, shoes, extra), with a running total. Then she can **Save as fit** or **Add outfit to bag**. Her closet has four tabs: **Active picks** (her latest search), **Saved** (each piece has **Add to bag**), **My fits** and **Bag** (pin bag pieces too, or **Move to saved**).
8. **Bag → receipt + shopping route:** a receipt-style cart, plus a route grouped by store. Each item links to its real product page and each store opens in Google Maps. She checks price and size herself and buys on the store's own site or in person.

## 3. Core claim
We pull the steps between *discovering* a look and *buying* it into one flow. Christensen's **Law of Conservation of Attractive Profits**: when you integrate the fragmented steps of a value chain where the experience isn't good enough yet, you capture the value. Today TikTok and Pinterest own discovery, and Zara and Depop own the sale. Trendie owns the path between them: *"saw it on Pinterest" → "bought it in SoHo."*

## 4. Why this beats a plain chatbot
We tested this (TEST_LOG section 1): ChatGPT with web search *can* return real products, links and NYC stores, so that alone isn't our edge. What it got wrong is where Trendie is built differently:
- **Prices it contradicts:** the same jeans at $22.73 and $34.97 in one answer. Trendie shows the price from the listing itself.
- **Your size, in a store:** ChatGPT said it can't check. Trendie checks each item ("📦 Live stock in my size").
- **In person vs online:** ChatGPT mixed Walmart and Target online picks in with NYC stores. Trendie's code keeps real stores and online sellers apart.
- **Taste on purpose, not by memory luck:** style DNA + ♡ saves re-rank every search, and you can edit them.
- **No ads**, plus a rack, saved fits and a bag that stay with you.

## 5. Where a human checks the AI
- **Taste stays human.** Claude is good at following explicit taste, not inventing it. Bhoomika supplies the direction (her pins and her words), and she can edit or redo her style DNA anytime.
- **Code checks Claude, not the other way round.** Prices, sizes, departments, store caps and "in person vs online" are decided by code, not by the model. Claude only scores and explains.
- **She confirms before buying.** Trendie never buys anything. Every item links to its real page so she checks price, size and stock herself.
- **Stock honesty:** Google tells us which stores carry an item and whether her size exists, not which shelf has it. The app says to call ahead.

## 6. Cost (measured Dec 2)

**How we measured:** on Wed Dec 2 (~10:10 PM ET) we ran 10 real searches through the live app (Sonnet 5.5 ranking, In person + Online on). The Claude Console's "Spend this month" went from **$0.23 to $0.34**. That's **$0.11 for 10 searches, ≈ $0.011 per search** (rounded to the cent by the dashboard). SerpApi is priced per call.

| Per search ("one run") | Cost |
|---|---|
| Claude ranking (1 call, Sonnet 5.5, ~40 products) | **~$0.011** (measured) |
| SerpApi: 2 calls (online + nearby) at $25 / 1,000 | **$0.05** |
| **Total per run** | **≈ $0.06** |
| Extras: live stock check (1 SerpApi call) | $0.025 each, only when tapped |
| Extras: style DNA (1 Claude call with images) | once per user at sign-up; not measured separately |

**The prof's formula, 50 users:** cost per run × runs per user per month × 50 users + hosting

= $0.061 × 10 searches × 50 users + $0 hosting ≈ **$30 / month** (about **$0.60 per user**).
- SerpApi: 10 × 2 × 50 = 1,000 calls = exactly the **$25 Starter plan**. Heavier use (more searches or stock checks) moves to Developer, $75 for 5,000.
- Claude: ≈ $5.50.
- Hosting: **$0** (GitHub Pages + Supabase free tier).

**What this tells us:** about **80% of the cost is the search API, not the AI.** The obvious next saving is caching repeat searches.

## 7. How we reach our first 50 users
**Who exactly:** NYU students (Stern first) who already pin outfits on Pinterest and shop SoHo / Depop, mostly women 18–22, like Bhoomika. These are people who'd send a friend a Pinterest board before they'd open a shopping app.

**Where we find them (in order):**
1. **Friends of the team, 5–10 people:** Bhoomika and her friends. They test with no coaching (TEST_LOG section 3), and each one brings one friend who shops the same way.
2. **EEG's women's Slack channel** (Lia is a member). One post with a 20-second screen recording.
3. **Stern and NYU group chats and social clubs** we're already in, through friends. A post plus a QR code that goes straight to sign-up.
4. **Our Gen AI Lab class:** the Dec 8 demo and the public product page.

**What we say:** *"Link your Pinterest, tell it the vibe ('going-out top under $60'), and it finds real pieces you can grab in a store near NYU today. Free, takes 2 minutes, no email confirm."*

**How we'll know it's working:** they finish sign-up without help, run a second search on their own, and ♡ save or bag at least one real piece.

---
*Open questions:* how many searches per user per month in real life (we assumed 10) · whether to cache repeat searches to cut SerpApi cost
