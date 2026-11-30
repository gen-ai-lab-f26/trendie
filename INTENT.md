# INTENT.md: Trendie

*A 90s, Clueless-inspired shopping app: drop in your inspo, get real items you can buy, and dress your avatar like Cher's computer closet.*

**Team:** Lia Kostas, Chris Volpe · **Status:** first draft, Nov 24

---

## 1. Who we're building for
**Bhoomika**, a 19–20-year-old NYU student who's new-ish to the city. She wants to be on trend and in the know, but still authentically herself, and a little niche. For her and her friends, standing out *is* how you fit in and get seen as cool. She's a real person we can reach and test with.

## 2. Her workflow today → with our app
**Before:** Her inspiration and her shopping happen in different places, and she connects the dots herself.
- Finds trends and niche looks on **TikTok and Pinterest** (her "sources of truth").
- Wanders the biggest **SoHo stores like Zara** because they have the most options.
- Turns to **Depop** when she's on a time or price budget.
- Screenshots, tabs, and memory hold it all together.

**After:** One place, from "I saw it" to "I bought it."
1. Sign up and pick a 90s cartoon avatar.
2. Search three ways: upload Insta screenshots, upload Pinterest pins, or just describe it ("Noggin search").
3. Get real, buyable recs from big stores and resale, filtered by online vs. in person.
4. Snap pieces onto her avatar paper-doll style, then **Save**, **Trash**, or add to **Cart**.
5. Review a receipt-style cart, and if she's in NYC, get a shopping map of SoHo stores.

## 3. Core claim
We pull the steps between *discovering* a look and *buying* it into one flow. Christensen's **Law of Conservation of Attractive Profits** says that when you integrate the fragmented steps of a value chain where the experience isn't good enough yet, you capture the value. Today TikTok owns discovery and Zara owns the sale. We own the path between them.

## 4. Why this beats a plain chatbot
ChatGPT can suggest outfit ideas, but it can't:
- turn her Pinterest or Insta screenshots into **real items with current prices**, from big stores and resale side by side;
- **show the pieces on her avatar** so she can mix and match;
- keep a **saved closet and a cart** across sessions;
- **map where to shop in person** in NYC.

The 90s nostalgia and the fun, game-like feel are the cherry on top: they're why she'll come back.

## 5. Where a human checks the AI
- **At the start: taste stays human.** AI doesn't have a sharp sense of taste, but it executes well on explicit instructions. Bhoomika supplies the creative direction (her inspo and words). The AI does the legwork of finding and matching items.
- **At the cart: she confirms before buying.** The app never buys anything on its own. She checks each item's price, size, and link herself, since AI can get prices wrong or pull sold-out items.
- **Map honesty:** the map shows stores that carry a brand, not live stock.

## 6. Cost per run (estimate; to confirm once built)
| Step | Rough cost |
|---|---|
| Claude (mid-tier model) reads inspo and writes searches | ~$0.03–0.06 |
| Shopping search API, a few queries | ~$0.01–0.05 |
| Background removal for try-on | free (open source) to a few cents |
| **Total** | **~$0.10 per run** |

Budget for the class project (testing plus 50 users doing a few runs each): roughly **$20–50**. We'll replace these with real numbers from our API dashboards.

## 7. How we reach our first 50 users
Start inside **Stern**. Women at Stern actively look for peers with shared interests, and tight-knit communities make them easy to reach directly:
- **EEG's women's Slack channel** (Lia is a member).
- Other social Stern clubs and group chats, through friends like Bhoomika.
- Ask each early tester to bring one friend who shops the same way.

---
*Open questions:* which shopping API · which color vibe (A–D on the design canvas)
