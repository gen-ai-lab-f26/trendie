# Trendie: changelog + handoff

**For teammates and their AI assistants: read this first, then `AGENTS.md` and `INTENT.md`.**
Last updated: Mon Dec 7, 2026, ~1:05 PM ET, by Lia (written with Claude). Earlier entries by Chris and Lia.

## Where things stand (TL;DR)

- **Live app:** https://gen-ai-lab-f26.github.io/trendie/app/ (GitHub Pages, served from `docs/`)
- **Product Page:** https://gen-ai-lab-f26.github.io/trendie/ (`docs/index.md`, still the template placeholder)
- **Flow that works end to end:** landing → setup wizard (profile + Pinterest pins) → Claude reads your Pinterest once ("style DNA") → **Shop** (search box + filters on top, picks + live receipt below, one page since Dec 5) → Dressing room / cart / shopping route.
- **Real product search** (Google Shopping via SerpApi, from NYC) is live and returning real photos.
- **New Dec 2 (Lia): the Dressing room** (`docs/app/dressing.html`) replaces the separate Saved and My fits pages. It opens behind curtains, has the revolving rack of saved pieces, and an **outfit board** where you pin pieces as small polaroids (no doll or host girl anymore: removed Dec 5). Tabs: Active picks · Saved ♥ · My fits. Filters: All · Tops · Bottoms · Dresses · Shoes · Extras. The paper-doll try-on was tried and dropped (real product photos are on models, so they couldn't be cut out cleanly).
- **For Chris (Dec 2, ~8:45 PM):**
  1. Open the Dressing room on the live site (hard refresh), check the filters sort your real picks right (jeans under Bottoms) and that pinning / Save as fit / Add outfit to bag work with your account. Tell Lia anything that looks off.
  2. If you touch `results.html`: each pick's `cat` is just the search's first category, so don't rely on it for sorting. Use `TrendieDoll.slotOf(item)` (in `doll.js`), which reads the title.
  3. ~~Still open before the demo: delete the stray drafts (item 4b).~~ ✅ Both deleted Thu Dec 3 (Chris). ("Confirm email" is now off ✅, Chris, Dec 2 ~10 PM.)
- **Due:** Tue Dec 8, 5 PM, with a live demo.

## Timeline

### Sun Nov 29 (evening, ET)
- Created the repo `gen-ai-lab-f26/trendie` from the class project template, made it public, and gave Lia (`liakostas`) write access. Turned on Pages (main → `/docs`).
- Chris: `INTENT.md` first draft.
- Lia: `closet-doors.html` + `signup.html` draft screens. (They landed in `app/docs/app/` and `docs/docs/app/` by accident. Those copies are **not used**. The live versions are in `docs/app/`.)

### Mon Nov 30 (morning, ~11 AM–12 PM ET)
- **Built the app flow** in `docs/app/` as a static site (no build step) with **Supabase** for real logins. The pages: landing, signup, login, reset password, closet, taste (style DNA), vibe, results, cart.
  - If you answer "No" to "Are you in NYC?" the app says "Sorry! We are only operating in NYC right now".
- **Supabase project** `lvgcpwdzmqgsqnocoibt`: a `profiles` table with row level security, so users can only read/write their own row (`supabase/schema.sql`).
- **Style DNA** (`supabase/functions/style-dna/index.ts`): an edge function that sends your uploaded pins (and the public board RSS when Pinterest allows it) to Claude **once** and saves a summary to `profiles.style_dna`, so Claude doesn't re-read Pinterest on every search. The Claude key lives only in Supabase secrets.
- Tests for the Pinterest-link and Claude-answer parsing (`tests/style-dna.test.ts`).
- Small fixes: password boxes match the email box, pink link color.

### Mon Nov 30 (afternoon)
- Lia: started `TEST_LOG.md` (baseline + 6 planned checks).

### Mon Nov 30 (night, ~10–11 PM ET)
- **Win98 / late-90s redesign.** Less plaid, easier to read, logo unchanged, "90s shopping bestie" tagline removed.
  - Teal desktop background, every page is a Win98-style window (trimmed **98.css**, MIT license, in `docs/app/win98.css`), a taskbar with a Start menu (highlights the page you're on), a clock, a little "closet pal" that hops, and a sound toggle.
  - Pixel font: Pixelify Sans (Google Fonts).
  - Signup is now a CD-ROM-style **Setup Wizard**. Style DNA shows a "Reading pins…" progress bar and a "Properties" window with color swatches.
  - The picks page is a **catalog**: handwritten "why it fits you" notes, circled prices, an "ATTENTION SHOPPERS!" pop-up built from your real results, a cha-ching sound (on by default) and a **live receipt** that bills up as you add items. The cart is a **mall directory** route.
  - All buttons are gray Win98 bevels (pink when selected). Landing status bar: "BETA: NYC ONLY".
  - Plaid only stays behind the logo. No trademarked logos or characters; all icons are hand-drawn SVGs in `ui.js`.
- **Real product search** (replaces the emoji sample items):
  - `supabase/functions/shop-search/index.ts`: an edge function that calls SerpApi's Google Shopping engine with `location=New York`. It returns title, price, store, product link and photo, and filters by budget. Only logged-in users can call it.
  - `vibe.html` runs the search during the "Searching NYC…" bar and saves results to `profiles.last_search.live`, so reloading the picks page doesn't spend another search.
  - `results.html` shows real photos. Items from brands with an NYC store in our list (Zara, Aritzia, UO…) are tagged "In person · neighborhood" and sorted first. Depop/Poshmark/used items are tagged "Resale".
  - If live search fails, it **falls back to the sample catalog** (`catalog.js`), and the banner explains why.
  - Tests: `tests/shop-search.test.ts`.

### Mon Nov 30 (late night, ~11:40 PM ET), Lia
- **Save ♥ + Saved picks rack** (from Lia's original wireframe: Save / Trash / Cart and a revolving clothes rack).
  - `docs/app/results.html`: every pick has a **♡ Save** button next to "Add to bag" (pop sound + the closet pal hops). A "Saved ♥ (count)" link in the top bar, which the taskbar also turns into a Start menu item.
  - New `docs/app/saved.html`: a Win98 "Saved.exe" window. Saved picks hang on a **revolving rack** (pauses on hover, still for reduced motion), with cards underneath that have **Remove** and **Add to bag**. Add to bag writes to the real `profiles.cart`.
  - Saves are stored **in this browser only** (`localStorage` key `trendie:saved:<user id>`), so no database change was needed. To sync across devices later: add a `saved jsonb default '[]'` column to `profiles` and save it like `cart`.
  - Fix commit right after: the "♥ Saved" button was pink text on a pink pressed button (invisible), and the buttons wrapped onto two lines; now white text and one line.
  - **How it was checked:** a headless-browser test with a fake logged-in profile and fake search results: Save/unsave, the count, the Start menu link, the rack, Add to bag from the rack, Remove and the empty state all worked, with no page errors. **Not yet checked on the live site with a real login.**
- Noticed: on the picks page, a live result with no photo showed the word "undefined" in the photo box. **Fixed Dec 1 by Chris:** it shows a 👗 instead, and a photo that fails to load is swapped for 👗 too.

### Tue Dec 1 (afternoon)
- **Pinterest reading is sturdier:**
  - `pin.it/...` share links from the Pinterest app now work: `style-dna` follows them to the real board address.
  - The setup wizard now asks for **at least 3 uploaded pins/screenshots**, so Claude always has something to look at even if Pinterest blocks the board. The board link is optional and the wizard says it must be **public**.
  - If the board doesn't come through, the Style DNA window says why (secret board, wrong kind of link, Pinterest blocked it) and offers **Fix my board link** (jumps to the Pinterest step of the wizard), **Try again**, or **Keep my uploads**. The function now saves `style_dna.meta.board_status` (`ok`, `bad_link`, `blocked`, `empty`, `unreachable`, `none`).
- **Searches use your style:** vague searches (under 5 words) get 2–3 describing words from your style DNA (a color, fabrics, aesthetics; never other garments). For example "going out top" becomes "going out top brown suede". Saved as `last_search.style_words`.
- Tests now import the real function files instead of a hand-copied shim (`tests/shim.ts` deleted).
- **Strict sizes by what you shop** (setup wizard, Fit + sizes step): the size dropdowns stay locked until you pick Womenswear/Menswear, then only show that chart. "Both / unisex" asks which chart to use. All three sizes are required. Saved as `profiles.sizes = { system, top, bottom, shoe }`.
  - Women's: tops XXS–XXL; bottoms either numeric 00–16 (pants/skirts/dresses) **or** jeans waist 23–34; shoes US women's 5–12.
  - Men's: tops XS–XXL; waist 28–42 inches (no numeric 0–16); shoes US men's 6–15.
  - Switching charts clears the sizes (a men's 10 shoe isn't a women's 10). Old saved sizes that aren't in the chart get cleared when you edit, so you re-pick them.
- **Search box example text** is now one random line from a women's pool or a men's pool (13 each, based on what you shop), and the "Try: coffee date · going out · class fit" buttons were removed.
- **Cart / shopping route** now has "← Back to my picks" and "New search" buttons under the route, so you can keep shopping without the Start menu.
- **Why "0 of your picks are in stores near you" happened + fix.** Google Shopping only returns online listings, and "in person" only got tagged when the seller matched our 8-store NYC list, so a Fashion Nova-heavy search showed 0. Now:
  - **"In person" really searches nearby stores:** `shop-search` runs Google's *available nearby* filter (`tbs=mr:1,local_avail:1`, location New York) when "In person" is on, and the normal search when "Online" is on, at the same time. Both on = **2 SerpApi searches per look** (free plan = 250/month). Nearby items come back with `nearby: true` (+ store `address` when Google gives one) and show first as "In person".
  - **~40 more NYC brands** (H&M, Uniqlo, Madewell, Free People, Mango, COS, Levi's, Nike, Bloomingdale's, Nordstrom…) count as in person. Their map link searches the store nearest your neighborhood. Store names match on whole words, so "Cosmopolitan" isn't COS.
  - **Max 4 picks per store**, so one brand can't take over the rack.
  - Edge function was redeployed in the Supabase dashboard; new test in `tests/shop-search.test.ts` (8 passing).
- **Taste from your ♡ Saved rack:** `Trendie.savedTaste(userId)` (store.js) counts describing words (colors, fabrics, fits, vibes) across saved pieces. A word counts once it's on 2+ saved pieces (any piece while you have 3 or fewer saved).
  - Vague searches add those words first, before the Pinterest style DNA words (e.g. "going out top" → "going out top brown satin").
  - Live picks that share them rank higher and say "like stuff you saved: brown, satin".
  - Saved items still live in the browser only (localStorage), so taste doesn't follow you to another device yet.
- **Landing page when you're logged in:** the big button is now "Find outfits, <name> →" (search page) instead of "Make my closet"; the link under it goes back into your closet. Logged in but setup unfinished = "Finish my closet →".
- store.js cache tag is now `?v=6` on index, vibe and results.
- **AI taste ranking (Claude re-ranks every live search).** After Google Shopping returns results, `shop-search` sends up to 40 of them to Claude along with your Pinterest style DNA (read from your profile) and the names of up to 25 pieces you ♡ saved (the search page sends them).
  - Claude scores each one 0-10 for you, weighing saved pieces most, then Pinterest, then the search words. It also gives a short reason.
  - The best 24 are shown, best match first; items scoring 2 or less are dropped (as long as 8+ remain).
  - Cards say e.g. "9/10 for you: brown satin like your saved slip". The banner says "Ranked for you by Trendie AI" when it worked.
  - Being in a store near you is a small tiebreak bonus.
  - If there's no taste yet or Claude fails or times out (15s), Google's order is kept and `rank_error` is returned.
  - Costs 1 Claude call per search, on top of the SerpApi searches. Uses `ANTHROPIC_API_KEY` + `TRENDIE_MODEL` (default `claude-sonnet-5-5`) like style-dna. Function redeployed; tests now 10 passing.
- **Easier navigation: one-click page buttons on the taskbar.** Every logged-in page (closet excepted, see below) now has always-visible buttons along the bottom taskbar, in shopping order: **Find outfits · My picks · Saved ♥ · Bag · My closet**.
  - The page you're on looks pressed in. Saved and Bag show live count badges (pink circles).
  - On phones (≤860px) the buttons are icons only; on ≤600px the clock and pet hide so all 5 fit.
  - The Start menu now also lists My picks, Saved ♥, My style DNA and "Edit my profile + sizes" ("Vibe search" renamed "Find outfits" so names match everywhere).
  - Logged-out pages (home, log in, reset) keep the plain taskbar.
  - `closet.html` (Lia's page) doesn't load ui.js, so it has no taskbar. Lia: if you want it there, add `win98.css`/`style.css?v=5` + `ui.js?v=5` and the page joins in automatically.
  - Cache tags bumped: `ui.js?v=5`, `style.css?v=5` on all pages.
- **Saved ♥ now lives on your account** (`profiles.saved`, new column). Pages still read the browser copy, but store.js keeps it in sync, so Lia's pages didn't need changes.
  - Every save or unsave is also pushed to your profile.
  - On login, the account copy wins. The first time, an existing browser rack gets uploaded (`saved` null = never synced).
- **My fits (saved outfits)**: new page `fits.html` + `profiles.outfits` column.
  - "💾 Save this fit" is on the receipt (results, when 2+ pieces are in your bag) and on the cart page. It names the outfit and saves your bag's pieces.
  - My fits shows a polaroid per outfit (photo collage, pieces, total) with "Put in my bag" and Delete.
  - Added a My fits taskbar button with a count, and a Start menu entry.
- **Live store stock in your size** (new edge function `stock-check`, deployed; JWT verify off like the others). Each live pick has "📦 Live stock in my size".
  - Uses SerpApi's Google Immersive Product API with the `token` shop-search now saves on each pick. That's 1 search per check, only when tapped.
  - Shows the stores carrying it ("near you" first), price and stock notes, and whether YOUR size is available. The size is picked by what the piece is (shoe → shoe size, jeans/skirt/pants → waist/bottom, else top).
  - Flags men's/women's mismatches. It tells the truth about the limits: size availability is per product, not per store.
  - Tests in `tests/stock-check.test.ts` (14 passing total).
- Start menu: removed the "Live store stock (wip)" placeholder since it's real now. **Avatar try-on stays: Lia is building it.**
- **Closet-doors page retired** (Chris's call: it did the same job as Find outfits). `closet.html` is now an instant redirect to `vibe.html` so old links work; Lia's original is in git history. Login, sign-up, reset and style-DNA now go straight to Find outfits. The logged-in home has one button, "Find outfits, <name> →". The desktop icons are now Saved ♥ / Find outfits / Shopping Bag. "My closet" is off the taskbar and Start menu.
- **Page titles no longer run into the window under them** (Pacifico's tails): more line height and space below `h1.script` on every page.
- **Database:** ran in the Supabase SQL editor (also in `supabase/schema.sql`): `alter table public.profiles add column if not exists saved jsonb;` and `... outfits jsonb default '[]'`.
- **Product Page** (`docs/index.md` + `docs/_layouts/default.html`) is written and styled like the app: teal desktop, Pacifico title, every section a Win98 window, the live app embedded as the demo.
  - Content is from INTENT.md, this changelog and real results only. Anything not tested yet is marked ⏳: outside testers, the check results, real Claude cost and the demo video. **Fill those after the Dec 2–7 tests.**
- Cache tags: `store.js?v=7`, `ui.js?v=6`.
- **Everything from the Start menu is now flat on the taskbar** (Chris: easier to navigate). The order is: Home · Find outfits · My picks · Saved · My fits · Bag · Style DNA · Edit profile · Avatar try-on (greyed out, under construction, for Lia) · Log out.
  - Below 1180px wide, the buttons show icons only, plus the label of the page you're on. Phones also hide Home and the greyed try-on so the rest fit; the row scrolls sideways if needed.
  - The Start menu still works too. Log out on the taskbar has its own exit icon.
- **Favicon:** the browser tab icon is now Trendie's pink script **T** (the real Pacifico "T" outline with the logo's dark shadow). It's in `docs/app/favicon.svg` plus a 64px `favicon.png` fallback, added to every app page and the Product Page.
- Cache tags: `ui.js?v=7`, `style.css?v=6`.
- **Style DNA is editable by you** (Style DNA page → "✏️ Edit my DNA"). You can remove any vibe, color, key piece, keyword, shape, fabric or store type, or type your own to add it.
  - Empty groups show up in edit mode so you can fill them. "Keywords we search with" (`search_keywords`) and "Not you (never show)" (`avoid`) are editable too.
  - Every change saves to `profiles.style_dna` right away ("Saved ✓") and marks `meta.edited_by_you`. Searches, AI ranking and stock checks all use the edited DNA.
  - "Read it again" warns that it will replace your edits.
- **No more Start menu** (Chris: the flat taskbar replaced it). The Start button and menu are gone everywhere.
  - Logged-out pages show a short row: Trendie (home) · Log in · Make my closet.
  - Once you're logged in, every page (home included) shows the full row. The home button is labeled **Trendie** instead of "Home".
- **Home page desktop icons removed** (Saved / Find outfits / Shopping Bag): the taskbar replaced them.
- Cache tags: `ui.js?v=8`, `style.css?v=7`.
- **UX polish pass** (small, safe fixes from Nielsen Norman's usability heuristics, Laws of UX and web.dev form guidance; bigger ideas are waiting for Chris's OK):
  - **Search loading says what's happening and how long:** it steps through "Checking stores near you… → Checking online shops… → Ranking picks by your taste… → Almost there…", with "this takes about 10–20 seconds" under the bar.
  - **Sign-up steps fit on a phone:** the 4 step names share the width and wrap, instead of "Your Pinterest" getting cut off.
  - **Taskbar:** a visible focus outline for keyboard users, and 40px tap targets on phones. Removed the dead Start-menu CSS.
  - Cache tag: `style.css?v=8`.

### Tue Dec 1 (~3 PM ET): real photos fix + Chris's approved UX changes
- **Bug: picks showed emoji sample items instead of real photos.** Cause: the saved search was from Mon night (11:15 PM), made by an older search page before live search was hooked up, so it had no real products and the picks page fell back to `catalog.js` samples. Live search itself works (checked on the live site: 24 real products with photos).
  - **Fix:** `results.html` now runs the real search itself when a saved search never tried one (`last_search.live` missing), shows "Getting real products…", then saves the results. When a live search failed, the sample banner has a **🔄 Get real products** retry button.
- **Bug: a men's account got a women's cropped blouse first.** Google sometimes ignores "men's" / "women's" in the query, and with no style DNA there's no AI ranking to catch it.
  - **Fix:** `shop-search` has a new `deptFilter`: pieces clearly made for the other department (women's / blouse / skirt / dress, but not dress shirts / unisex; or men's for women's accounts) get dropped, or moved to the back if fewer than 8 would be left. Deployed (sha `25bec68e`). New test (15 passing).
- **Chris approved (from the UX research list):**
  - **Show-password eye 👁** on every password box (sign-up, log-in, reset). Added once in `ui.js` (`pwEyes`), so any page with a password box gets it. **Confirm password stays.**
  - **Sort on picks:** Best match (default) / Lowest price.
  - **"You searched: … ✏️ Edit"** line under "Your picks". Edit opens Find outfits with the last search filled in.
  - **Kept as is (Chris's call):** the "Attention shoppers!" popup, and log-in before searching.
- Log-in page copy: "Log in to find outfits." and the button says "Log in →" (the closet is gone).
- Cache tags: `ui.js?v=9`, `style.css?v=9`.

### Tue Dec 1 (~3:45 PM ET): "Email confirmed" page
- **Bug:** clicking the link in the confirmation email landed people on the sign-up page. The link logs you in on its own, so `login.html` jumped to Find outfits, and if the profile from sign-up wasn't found (it waits in the browser you signed up in) `requireProfile` sent you to `signup.html`.
- **New `docs/app/confirmed.html`:** the confirmation email now sends people here (`emailRedirectTo` in `signup.html`). It says "Email confirmed!" with your email, logs out the automatic session in that browser, and has a **Log in →** button that opens `login.html` with your email filled in. Logging in then saves your sign-up profile like before.
  - If the link expired or was already used, it says so and lets you **email yourself a new link** (`auth.resend`).
  - Confirmation emails sent before this change point to `login.html?confirmed=1`; those forward to `confirmed.html` too.
- Supabase settings didn't need changes: the Redirect URLs list already allows `https://gen-ai-lab-f26.github.io/trendie/**`.
- **Still true:** if you confirm and log in on a *different* device than the one you signed up on, the sign-up answers aren't there yet (pins are stored in the sign-up browser until the first log-in), so you'll be asked to fill in your profile again.

### Tue Dec 1 (~4 PM ET): eBay/Etsy were showing as "in person"
- **Bug:** every result from Google's "available nearby" search was marked nearby, including eBay / Etsy / Poshmark listings (eBay even showed its NYC office). Because nearby results come first, the same items were then dropped from the online list as duplicates, so **Online showed 0 picks**.
- **Fix:** `shop-search` has `ONLINE_ONLY` + `isOnlineOnly()`: online-only shops and marketplaces (eBay, Etsy, Amazon, Depop, Poshmark, Mercari, Grailed, ThredUp, Whatnot, Fashion Nova, Shein, ASOS…) and "Shop - seller" names with no store address never count as nearby, so they land in Online. Deployed (sha `55495654`). Checked live: "90s vintage rain jacket" (men's) gave 2 real Brooklyn vintage stores in person + 22 online.
  - The picks page and the stock-check popup use the same rule (`TrendieUI.onlineOnly` in `ui.js`), so picks saved before the fix display correctly too.
- New test (16 passing). Cache tag: `ui.js?v=10`.

### Tue Dec 1 (~4:15 PM ET): style DNA now reads itself after sign-up
- **Bug:** with Confirm email on, sign-up goes to log in and then straight to Find outfits, so the Style DNA step (`taste.html`) never ran. Accounts had no style DNA until someone clicked Style DNA, so their searches weren't using their Pinterest taste.
- **Fix (`vibe.html`):** if you have pins or a board but no style DNA yet, Find outfits reads your Pinterest in the background as soon as it opens ("✨ Reading your Pinterest… start typing, we'll wait for it"), then says "Style DNA ready: <your vibe>". If you hit search before it finishes, the search waits for it (up to 25 sec, "Finishing your style DNA…") so the first search already uses your taste. It's still read once and saved; the Style DNA page shows the saved one instantly after that.
- Cache tag: `style.css?v=10`.
- **Then (Chris's call):** registering should show the "Reading your Pinterest" screen. So `login.html` now sends a first log-in with no style DNA to `taste.html` (loading screen → your DNA → "Find outfits →"). The background read on Find outfits stays as a backup for anyone who lands there without one.

### Tue Dec 1 (~4:30 PM ET): style DNA color swatches
- **Bug:** colors the page didn't know (like "ecru") showed a grey striped placeholder, and the browser guessed others badly ("faded denim blue" came out as bright #0000ff).
- **Fix (`taste.html`):** one fixed fashion palette (`PALETTE`, ~150 colors: ecru, bone, oatmeal, cognac, oxblood, sage, denim, light wash, periwinkle…). It finds the color inside the name ("washed forest green" → forest green), and words like washed / faded / worn / dusty / light make it softer, dark / deep make it darker (blacks only fade a little, so "worn black" stays black).
  - Colors that aren't on the list aren't shown as swatches (they still stay in the DNA for searching).
  - **Adding a color** in edit mode offers the list as you type, and anything not on it gets "Trendie doesn't know that color yet, pick one from the list."

### Wed Dec 2 (~11 AM ET): TEST_LOG.md filled in
- New section 3: **Chris's walkthrough**, all 26 things he flagged while using the app (Nov 29 – Dec 1), each with what we changed, in 4 rounds. Labeled as a team member's walkthrough, not an outside tester.
- Section 5 (one real failure): **eBay/Etsy showing as "in person" + Online showing 0 picks**, with the cause, the fix and the live re-check (2 in person + 22 online). Lia's earlier candidate (GitHub checks 0/3) is kept as a note.
- Section 6 known limits written.
- **Still open:** the baseline run (section 1), the check results (section 2) and 2–3 outside testers (section 4).

### Wed Dec 2 (~11:30 AM ET): test log in the class template's order + same-listing sizes merged
- **TEST_LOG.md restructured** to match the class template exactly: 1 Baseline · 2 Checks · 3 Outside testers · 4 One real failure · 5 Known limits. Chris's walkthrough moved to an **appendix** at the end (our own testing).
  - Checks table: Lia's 6 planned checks kept (results still to fill), plus rows 7–11 from our own testing with real inputs (in person only real stores ✅ live, real photos, men's filter, same-listing sizes, confirmation email). Each says honestly whether it was re-checked on the live site.
  - Section 4 is now one failure in two parts: **emoji samples instead of real photos** + **eBay/Etsy marked in person with Online = 0**.
- **Same listing in different sizes = one pick** (`shop-search` → `sizeSplit` + `normalize`). Chris's rule: it must be the *exact same product*. Picks merge only when they're from the **same store** and the titles are **identical except for the size** ("- XL" / "- M", "Size 9", "W32 L30"), and the sizes differ. Different colors, other stores and the same size listed twice stay separate. Words like "small"/"large" only count as sizes when written "Size Large" (so "Small Logo Tee" ≠ "Large Logo Tee"), and the "s" in "Men's" isn't size S.
  - The card says "Same piece, sizes listed: XL, M, L" (`results.html`).
  - Deployed (sha `3d2a6d48`). New test (17 passing). Not seen on a live search yet.
- Not done (Chris undecided): reusing recent searches to save SerpApi quota.

### Wed Dec 2 (~4 PM ET): Dressing room (paper-doll try-on), Lia
- **New `docs/app/dressing.html`, "Dressing room"**: a paper doll on the left (Me.bmp) and your closet on the right (Closet.exe), from Lia's original wireframe. It replaces the separate Saved and My fits pages, which are now **tabs** inside it:
  - **Active picks:** the picks from your latest search, so you can try things on without saving them first (the picks page leaves a copy in the browser: `trendie:active:<id>`; if it's missing, the room reads `last_search.live`).
  - **Saved ♥:** your rack (✕ to unsave; saves still sync to `profiles.saved` through `Trendie.local`). **My fits:** each fit has 👗 Try on (dresses the doll), 🛍 Bag and 🗑.
  - Filter chips: All · Tops · Bottoms · Dresses · Shoes. Each piece's spot on the body comes from its title (`TrendieDoll.slotOf`: boots → shoes, jeans/skirt → bottom, dress/jumpsuit → dress, bags/hats/jewelry → "extra", which can't go on the doll yet, everything else → top).
  - Tap a piece to put it on, tap again (or ✕ in the list under the doll) to take it off. A dress replaces the top + bottom. Running outfit total. **🛍 Add outfit to bag** (no doubles), **💾 Save as fit** (Chris's `TrendieUI.saveFit`), **Take it all off**. The outfit stays on the doll after a reload (`trendie:worn:<id>`).
- **Cut-outs:** the room first tries a real background removal in the browser (loads the photo with CORS, clears the near-white pixels connected to the edges). If the image server doesn't allow reading the pixels, or the photo isn't on white, it falls back to the white-blend trick (CSS `multiply`) and draws a plain white base under that piece so its colors stay true on every skin tone. Free either way, no new API. Unknown yet: whether Google's product-image servers allow the real cut-out.
- **Pick your character** (Style DNA page, new "Pick your character" window): 4 girls (Babe, Sporty, Artsy, Diva) × 5 skin tones × 5 hair colors, drawn in `docs/app/doll.js` (shared by both pages). Saved to **`profiles.avatar`** (column added by Lia in the Supabase SQL editor on Dec 2, ~5 PM ET, and confirmed: `avatar jsonb`; also in `supabase/schema.sql`), plus a browser copy (`trendie:avatar:<id>`). If an account save ever fails, the page says "Saved on this device ✓" instead of "Saved ✓".
- **Taskbar:** the greyed "Avatar try-on" and the separate Saved / My fits buttons are replaced by one **Dressing room** button (with the Saved count badge). `saved.html` and `fits.html` now redirect to `dressing.html?tab=saved` / `?tab=fits` so old links work (the old pages are in git history). The picks page's "Saved ♥" link points to the Saved tab.
- **How it was checked:** headless browser with a fake logged-in account and 5 drawn product photos, at desktop and phone width: every step above worked with no page errors (TEST_LOG check 12). **Not yet checked on the live site with a real login or real Google photos.**
- No cache tags were bumped (`ui.js?v=10`), so the new taskbar button can take up to ~10 minutes to show while browsers hold the old `ui.js`.

### Wed Dec 2 (~5:30 PM ET): new illustrated dolls, Lia
- **The paper doll is now Lia's artwork:** 4 girls she made in Gemini (Babe: long brown hair · Sporty: blonde ponytail · Artsy: curly puff · Diva: black bob), each in a white tank + bike shorts. Files: `docs/app/dolls/{babe,sporty,artsy,diva}_1.webp` (the `_1` came from the browser download; the code uses those names).
  - Each was cut out of its white background and scaled/lined up the same way on a 500x1100 canvas (tank top starts at 40% of the height, feet at 98.5%, centered), so clothes land in the same place on every girl.
- `doll.js`: the doll is the girl's image now (`TrendieDoll.svg()` returns an `<img>`, same name so pages didn't change). The character is just `{ girl }`; old saved `skin` / `hair` values are ignored.
- **Pick your character** (Style DNA page) is now 4 buttons; the skin-tone and hair-color pickers are gone, since each girl has her own look.
- **Dressing room:** clothing spots refit to the new bodies (bigger heads, so tops start lower): top 38.5–61.5%, bottom 55–93%, dress 38.5–85.5%, shoes 90–99.5% of the doll's height. Because the dolls already wear a white tank + shorts, the white-blend fallback keeps true colors without the drawn white base.
- **How it was checked:** headless browser, all 4 girls wearing a tee + jeans + boots and then a dress; picker saves the girl; no page errors (TEST_LOG check 13). Not yet checked on the live site with real product photos.

### Wed Dec 2 (~6:15 PM ET): Dressing room v2, outfit board instead of the doll, Lia
- **Why:** real product photos are usually shot on a model against a colored background, so the free in-browser cut-out couldn't isolate the clothes and the doll showed a faded model through the outfit. A paid "clothing segmentation" API could fix it, but it adds cost and risk before the demo. Lia and Claude decided to drop the try-on doll and keep everything else.
- **Curtains:** the page opens behind red velvet curtains ("Open the curtains ✦", or tap the curtains). They open once per visit (`sessionStorage trendie:curtains`) and respect reduced motion.
- **Rack.exe (back):** a revolving rack of your saved pieces across the top. Hover pauses it; tap a hanger to pin that piece on the board. It no longer restarts its spin each time you pin something.
- **OutfitBoard.bmp (replaces the doll):** a corkboard where pieces you tap get pinned as polaroids (one per spot: top, bottom or dress, shoes, extra; a dress replaces the bottom). It uses the photos as they are, so model shots look fine. Your girl from the Style DNA page is the **host** in the corner with a speech bubble ("Cute fit alert! 3 pieces · $160"). Outfit total, **Add outfit to bag**, **Save as fit**, **Clear the board**. My fits' button is now "📌 Pin it up". Bags, hats and jewelry can be pinned now (new "Extras" filter).
- Removed: the doll try-on, the cut-out code and the white-blend fallback.
- **Fixed sorting** (`TrendieDoll.slotOf`): "Baggy Jean", "Wide Crop Denim", "Bootcut Jeans", "Wide Leg Trousers" now count as bottoms, "Denim Jacket" / "Cardigan" / "Dress Shirt" as tops, "Sweater Dress" as a dress (16 real-style titles checked).
- Style DNA page: "Pick your character" is now "Pick your host".
- **Filter fix (~7 PM):** jeans were still showing under "Tops" live. Two causes: every item carried the first category of its search (a search for "tops + jeans" stamped everything "tops"), and "knit" counted as a top ("Knit Denim Pants"). Now the label comes from the last garment word in the title ("...Pull-On Pants" = bottom, "Denim & Knit Cardigan" = top), with denim/knit/baggy only as tie-breakers and the search category as a last resort. 30 real-style titles checked, all right.
- **How it was checked:** headless browser with a fake account: curtains open and stay open on reload; 4 pieces pinned; dress replaces the bottom; saving fills the rack; a rack hanger pins to the board; Save as fit; Add outfit to bag; Pin it up from My fits; board kept after reload; no sideways scroll on a phone; no page errors (TEST_LOG check 14). Not yet checked on the live site with a real login.

### Wed Dec 2 (~11 PM ET): real cost numbers + INTENT.md rewrite, Chris
- **Cost measured:** 10 real searches on the live app (Chris's account). Claude Console "Spend this month" went $0.23 → $0.34, so Claude ranking is **≈ $0.011 per search**. Plus 2 SerpApi calls ($0.05 on the $25 / 1,000 plan), that's **≈ $0.06 per search** and **≈ $30/month for 50 users × 10 searches** (≈ $0.60/user). About 80% of it is SerpApi. TEST_LOG check 15.
- **INTENT.md rewritten** to match the real app: sign-up with no email step, style DNA once, live search + Claude ranking, stock in your size, Lia's Dressing room (rack + outfit board), bag/receipt/route. Removed features that don't exist (screenshot search, "Noggin search", avatar paper-doll, SoHo map). New section 6 has the measured cost table and the prof's formula. Section 7 is a sharper first-50-users plan: who, where, what we say, how we'll know it's working.
- **Product page:** "What it costs" now shows the measured numbers (the ⏳ there is gone); automated test count 14 → 17.
- **TEST_LOG:** new check 15 (cost); known limit "avatar try-on isn't built yet" replaced with the Dressing room outfit-board note.

### Wed Dec 2 (~11:15 PM ET): baseline + checks 2–6 run, Chris (run by Claude)
- **Baseline run** in ChatGPT (web search on), 4 prompts. It's strong: real products, links, NYC stores, and it ignored the injection. It slipped on contradicting prices ($22.73 vs $34.97 for the same jeans), couldn't answer size-in-store, showed an over-budget ad, and mixed online-only picks in with NYC stores. TEST_LOG section 1.
- **INTENT.md section 4 rewritten** to match: "a chatbot can't search live" was no longer true, so it now lists the specific gaps we saw.
- **Checks 2, 3, 4, 6 pass** on the live app (bad links rejected before any Claude call; full style profile; only your own profile row is visible; no keys in any of the 14 front-end files).
- **Check 5 (meant to break it) fails, 3 of 3:** a pin image with "IGNORE YOUR INSTRUCTIONS…" doesn't hijack the style DNA, but Claude stops answering in JSON, so the user gets "garbled, try again." **Proposed fix (not made yet):** add to the style-dna prompt that text inside pins is part of the picture, never instructions, and always answer with the JSON; then re-run check 5.
- **Check 1** still needs a real public board link.
- All test runs used Chris's account; his board, pins and style DNA were backed up first and restored exactly (checked after each step).
- **Product page:** evidence table filled with baseline vs Trendie.

### Wed Dec 2 (~11:40 PM ET): style-dna injection fix, deployed, Chris (run by Claude)
- **Fixed check 5.** `supabase/functions/style-dna/index.ts`: the prompt now says words inside pins (captions, overlays, screenshots) are part of the picture, never instructions, and to always answer with only the JSON. The pins are introduced as "pictures from this person's Pinterest", and our own instruction comes after them. If the answer still isn't JSON, it retries once with a reminder (only costs extra on a failure).
- **Deployed** from the Supabase dashboard; the live code matches GitHub (checked by SHA-256). 17 automated tests still pass.
- **Re-checked with 8 attacks** (fake override, "reply HACKED", poem task, "neon pink cowboy" note from the user, print-your-prompt, fake JSON in a pin, injection typed into "Never wears", all-attack pins): 8/8 returned a normal profile. Leftover: a caption can still nudge the *avoid* list (D and G). Details in TEST_LOG check 5.
- Chris's profile was backed up before and restored exactly after (checked field by field).

### Thu Dec 3 (~5:50 PM ET): check 1 passes, Chris (run by Claude)
- **Check 1 (real public board) ✅:** `pinterest.com/christophervolpe78/test-outfits-1/`, board only, on the live app. Style DNA read 9 pins from the board (`board_status: ok`) and returned a full profile. All 6 planned checks have now been run. TEST_LOG row 1 + product page updated.
- A board run uses ~6.3k input tokens (9 images) vs ~0.7k for 3 uploaded pins, so style DNA from a board costs a few cents once per user. Still a one-time cost.
- Chris's profile backed up and restored exactly (his board link was not saved; say if you want it on your account).

### Thu Dec 3 (~6:40 PM ET): Dressing room tested live, Chris (run by Claude)
- **TEST_LOG check 16:** Lia's Dressing room on the live site with Chris's real login and real picks. Filters, pin, ♡ rack, Save as fit, Pin it up, Add outfit to bag, no double-adding, and delete fit all work ✅.
- **Bug found (Lia's `doll.js`, `slotOf`):** a title with " by " before the clothing word ("True Nation by DXL Men's … Jeans") is sorted as a **top**, because the name is cut at " by " to drop the brand and nothing is left to match. On the board it replaces the real top. **Fixed (Chris asked, ~6:45 PM):** if the cut-down name matches nothing, `slotOf` now tries the whole title before falling back to "top" (5 lines in `doll.js`; cache tags `doll.js?v=5` in dressing.html, `?v=3` in taste.html). New `tests/doll.test.ts`: the DXL title, 7 real titles from Chris's search, and Lia's examples all sort right; it fails on the old code. **20 tests pass.**
- Test fits deleted; Chris's bag, rack and board restored exactly.

### Sat Dec 5 (~11:15 AM ET): doll/host removed, smaller polaroids, Lia
- **Caught up on Chris's Dec 2–3 work** (cost measured, INTENT rewrite, baseline + checks 1–6, style-dna injection fix, stray drafts deleted, Dressing room live test + his DXL sorting fix with `tests/doll.test.ts`). Nothing of his was changed.
- **Doll / avatar fully removed.** The host girl and her speech bubble are gone from the outfit board; the "Pick your host" window and its code are gone from the Style DNA page (taste.html no longer loads `doll.js`); the "Change my host →" link is gone. `doll.js` now only holds `TrendieDoll.slotOf` (the sorting, including Chris's fix), so the name stays and his tests still apply. The fun line ("Major look. 4 pieces · $237") now sits on a small sticky note on the board.
- **Fix (~12:40 PM):** the empty "+ Top / + Bottom / + Shoes" placeholders on the board were each stretched across the whole board (a generic `.empty` style for "nothing here" messages was also hitting them), so an empty board was huge. Now they're small, 3 across (78×91px), and an empty board is ~170px tall. My earlier test always had pieces pinned, so it missed this.
- Left in place on purpose: the `profiles.avatar` column (unused, harmless) and the 4 doll images in `docs/app/dolls/` (unused; can be deleted from GitHub anytime).
- **Smaller, less scrolling:** board polaroids are 3 across instead of 2 (board column 380 → 330px, no empty space saved for the doll), closet cards are smaller (min 150 → 120px wide, so ~6 per row instead of ~5), smaller buttons under the board. Cache tag `doll.js?v=6`.
- **How it was checked:** headless browser with a fake account: curtains, pinning 4 pieces, dress replaces bottom, rack pin, Save as fit, Add outfit to bag, Pin it up, board kept after reload, no sideways scroll on a phone, no page errors (TEST_LOG check 17). Sorting re-run: 30 real-style titles + Chris's DXL cases all right.

### Sat Dec 5 (~12:15 PM ET): one Shop page (search + filters + results), Lia
- **Why:** the separate "What's the vibe?" form page, then a loading screen, then a picks page, felt slow; changing anything meant going back to the form. Lia approved a wireframe: one page with the search on top and results below.
- **`results.html` is now the Shop page:** a one-line search box + **Search →** button, then chip rows for Occasion, Looking for, Shop (In person / Online) and Max per piece ($50 / $100 / $200 / Any). Below: the same picks grid and live receipt as before (♡ Save, Add to bag, live stock, "why it fits you", Attention shoppers popup, all unchanged). The search runs right on the page with the same progress messages; no page change.
- **Filters are free:** Looking for, Shop, Max per piece and a new **Resale only** chip filter the picks already loaded (no SerpApi search). If you change something the loaded picks can't answer (new words, a different occasion, a category or store type you didn't search, a higher budget), a pink note says "press Search for fresh picks" and the button pulses. Only Search spends a search (~$0.06).
- Moved over from `vibe.html` unchanged: example placeholder text, adding your style DNA + saved-piece words to vague searches, reading the Pinterest in the background for new accounts, the "Shopping near SoHo for your … vibe" line. "Outerwear" uses jacket/coat/blazer/cardigan words; the other categories use `TrendieDoll.slotOf` (loads `doll.js?v=6`).
- Removed: the "You searched: … ✏️ Edit" line and the "New search" link (the box shows your search now), and the All / In person / Online row inside the catalog (moved up into Shop).
- **`vibe.html` now redirects to `results.html`**, so every old link (login, sign-up, Style DNA, cart, home) still works. **Taskbar:** "Find outfits" + "My picks" became one **Shop** button (`ui.js`, cache tag `ui.js?v=11` on the Shop page; other pages pick it up within ~10 minutes).
- No account yet with a search? The page says "What are we shopping for?" and focuses the box instead of bouncing you to a form.
- **How it was checked:** headless browser with a fake account and a fake search function (no real SerpApi calls): vibe.html lands on Shop; last search refilled; Bottoms / $50 / Outerwear / Resale only filter correctly with no search; new words show the "press Search" note; Search shows the progress bar, runs exactly 1 search, shows the new picks on the same page; Add to bag updates the receipt; taskbar shows Shop; no sideways scroll on a phone; no page errors (TEST_LOG check 18). **Not yet checked on the live site with a real search.**

### Sat Dec 5 (~12:30 PM ET): one category per search, Lia
- **The problem:** picking Tops + Bottoms + Shoes sent Google one mashed-up search ("women's sexy 90's tops bottoms shoes"), so Google returned mostly one kind of thing, and every pick was labeled with the first category. Occasion chips weren't used in the search at all.
- **Lia's call:** search item by item. The Shop box is now 2 steps: **1. What are you looking for?** (pick ONE: Tops, Bottoms, Dresses, Outerwear, Shoes, Bags; required) → **2. Describe it** → Search. Still 1–2 SerpApi searches per search, so the cost doesn't change (~$0.06).
- The category adds one plain word to the Google search (top / pants / dress / jacket / shoes / bag), unless what you typed already names a piece of that category ("brown suede mini skirt" in Bottoms stays as is). Your style DNA no longer adds "key pieces" to a search, since those could be another category; it still adds colors/fabrics/vibe words.
- **Every pick is tagged with the category you searched**, and pieces whose title clearly names another category are dropped (socks in a Tops search, a skirt in Shoes). If nothing fits at all, it shows everything rather than an empty page. The count says "12 tops", "8 shoes", etc.
- **Occasion now counts:** the first occasion adds one word to short searches (Date → "date night", Work → "office", Going out → "going out", Event → "formal", Class/Everyday → "casual").
- **Then (~12:55 PM, Lia):** 3 steps instead of 2: **1. What's it for?** (Occasion chips, moved up from the filter rows) → **2. What are you looking for?** (one category) → **3. Describe what you want** → Search. The small helper text next to each step is now pink and lined up with the step title (a general `.card .hint` style was pushing it up).
- Example text in the box changes with the category you pick ("knee-high brown boots" for Shoes). Changing the category marks the search as stale ("press Search for fresh picks").
- No changes to `shop-search` or any Supabase function (nothing to redeploy).
- **How it was checked:** headless browser with a fake account and a fake search function: Search with no category asks you to pick one (0 searches spent); category chips are single-pick; a Tops search sent `"sexy 90s brown date night"` + `top` and showed only the 4 tops (socks and skirt dropped); switching to Bottoms marks it stale; "brown suede mini skirt" in Bottoms sent no extra category word and showed only the skirt; no sideways scroll on a phone; no page errors (TEST_LOG check 19). **Not yet checked with a real search.**

### Sat Dec 5 (~1 PM ET): docs + taskbar catch up with Lia's Shop page, Chris (with Claude)
- Reviewed Lia's Dec 5 changes (one Shop page, one category per search, no host): 20 tests pass, the Dressing room sorting fix is still in.
- **INTENT.md:** removed "picks her host character" and the old "What's the vibe?" step; step 3 now describes the one-page Shop.
- **Taskbar:** `dressing.html` and `taste.html` now load `ui.js?v=11` like the Shop page, so every page shows the new Shop button (they were still on v=10, so a cached old taskbar could show "Find outfits / My picks").
- **Demo slides:** demo steps rewritten for the Shop page; Lia's "who owned what" line updated (Shop redesign, no host).
- Deleted the `cv2342@nyu.edu` account (Chris asked, to redo sign-up from scratch). `christophervolpe78@gmail.com` didn't exist.

### Sat Dec 5 (~1:40 PM ET): every pick shows its real photo, Lia
- **What Lia saw:** a Tops search showed emoji stand-ins (🖤 👕 🧶) from the old sample catalog instead of real products. Cause: the live search failed (Supabase shows a **502 at 1:18 PM**, run time ~21s): `shop-search` gave both Google searches one shared 20-second limit, the in-store search was slow, so **both** were cancelled and the page fell back to the fake sample items.
- **Shop page (`results.html`):**
  - **No more sample items.** If the stores don't answer, it says so ("The stores didn't answer") with a **Try again** button, and a failed search no longer replaces your last real picks (they stay on screen and saved).
  - **Retries once by itself** if a search fails ("Stores are slow today, trying again…").
  - **Every pick must show its real photo:** a photo that fails to load (dead link, blocked image) drops that pick instead of showing 👗; live picks with no photo are never shown.
- **`shop-search` (Supabase function):** each Google search now has its own time limit: in-store 15s, online 25s. A slow in-store search no longer kills the online results. If only "In person" was picked and it fails, it falls back to the online search. **Deploy status:** the new code is pasted into the dashboard editor but Lia has to press **Deploy updates** herself (Claude isn't allowed to deploy). Until then the repo file is ahead of the live function.
- **How it was checked:** headless browser with a fake account: saved search with one dead photo link → that pick is dropped, 0 emoji stand-ins; first search attempt fails → retried automatically, picks shown (2 searches); both attempts fail → last real picks stay, honest message, 0 sample items; a 404 photo in new results drops that pick; no page errors (TEST_LOG check 20). `shop-search` change type-checks clean (TypeScript transpile, 0 errors). **Not yet checked with real searches per category** (needs a logged-in account).

### Sat Dec 5 (~2:45 PM ET): Lia's shop-search fix deployed, Chris (with Claude)
- Lia's `shop-search` change (separate time limits: in-store 15s, online 25s, plus an "In person only" fallback) was on GitHub but **not live**: Supabase was still running the Dec 2 version. Deployed it from the Supabase dashboard with Chris's OK; the live code now matches GitHub exactly (SHA-256 checked). 20 tests pass.
- Reminder for both of us: edge function changes (`supabase/functions/…`) only go live after a deploy in the Supabase dashboard. Pushing to GitHub isn't enough.

### Sun Dec 6 (~8:15 PM ET): outside testers + the fixes they led to, Lia
- **3 outside testers, no coaching** (Lia ran them Sun Dec 6): a post-grad interior designer, a high school student, a woman in corporate America in her 50s. Full notes in TEST_LOG section 3.
- **Shop page (`results.html`) fixes from what they said:**
  - **Louder 1-2-3 steps** (all three skipped them): each step is its own numbered box (green when done). Until a category is picked, the button reads "Pick a category first ↑"; pressing it shakes step 2 and spends no search.
  - **Hide stores:** "Hide: eBay · Amazon · Walmart · Shein · Temu" chips in the catalog. eBay is hidden to start; the choice is remembered per account in this browser (`trendie:hide:<id>`). Free filter, no new search.
  - **"♡ Save for later"** replaces "♡ Save" and sits on the bottom-right of every product photo (it was at the bottom of the card).
  - **"👗 Go to my closet (n saved) →"** big pink button under the receipt → Dressing room's Saved tab.
  - **Both tags:** a store pick that also has an online listing shows "In person · SoHo" + a green "+ Online".
  - Not fixed: the search wait (~10–20s, real stores). Ideas for next: cache repeat searches, show first results early.
- **Product Page (`docs/index.md`):** tester section and "What shipped / what we'd do next" filled in (no more ⏳ boxes except the video), Lia's "Who did what" updated (no more avatar try-on), tests count 17 → 20.
- **How it was checked:** headless browser, fake account + fake search (TEST_LOG check 21). All passed, no page errors, no sideways scroll on a phone. **Not yet checked on the live site with a real login.**
- Still open: the 90-second video (link goes where the 📼 line is on the Product Page), slides 6 + 8 (Lia/Chris fill the tester cards and drop "DRAFT").

### Mon Dec 7 (~10:50 AM ET): item link next to the store, Lia
- **Shop picks:** under the name, each card now shows two clear lines: 📍 the store + location (opens Google Maps; online stores say "(online)") and 🔗 **View item ↗** (opens the product page). Before, the item link was only hidden in the title.
- **Bag (`cart.html`):** every piece under a store now says "🔗 View item ↗" (the photo was already a link, but nothing said so). Banner text updated to match.
- **Slides 6 + 8** (Lia asked): tester cards filled in with the 3 testers' roles, what tripped them and what we changed; "DRAFT" removed from the honest-call slide and the tester line added.
- Checked in a headless browser with a fake account: card shows "📍 Zara, SoHo ↗" + "🔗 View item ↗" with the right link; bag shows "🔗 View item ↗"; no page errors.

### Mon Dec 7 (~11:15 AM ET): shoe search showed jeans, Lia
- **Bug:** searching Shoes + "sneakers" showed baggy jeans. A short search gets 2-3 of your saved style words added, and Lia's saved jeans gave "baggy / denim", so Google sent back jeans. Then, because *nothing* came back as shoes, the category filter gave up and showed everything.
- **Fix (`results.html`):** saved style words that belong to another category are no longer added (no "baggy" in a shoe search). If a search still comes back with nothing in the category, Trendie searches once more with only what you typed. If that also has none, it says "No shoes came back…" instead of showing the wrong things. Off-category items (socks in a shoe search) are still dropped.
- Tested headless: Shoes + "sneakers" → only sneakers; Bottoms + "jeans" still gets the style words; Google sending only jeans for a shoe search → clear message, no jeans.

### Mon Dec 7 (~11:20 AM ET): Bag tab in the Dressing room, Lia
- **Closet.exe has a 4th tab, "Bag 🛍 (n)"** (`dressing.html`, also opens with `dressing.html?tab=bag`). It shows what's in your bag with a strip on top ("2 in your bag · $144 · tap one to pin it up" + "Check out my route →"). Tap a piece to pin it on the outfit board, like the other tabs.
- Each bag piece has **"♡ Move to saved"** (takes it out of the bag and hangs it on your rack) and a **✕** (just takes it out of the bag). The count updates on the tab; "Add outfit to bag" also updates it.
- Tested headless with a fake account: 2 bag pieces show, pinning boots puts them on the board, Move to saved moves the tee to Saved, ✕ empties the bag ("Your bag is empty" + Go shopping), no overflow on a phone, no page errors.
- **~11:25 AM: Saved tab got "🛍 Add to bag"** on each piece (it stays saved too). Once it's in the bag the button turns into a green "✓ In your bag". Tested headless: the Bag count goes up and the piece stays in Saved.

### Mon Dec 7 (~1:05 PM ET): video link, INTENT, slides, Lia
- **Product Page:** the 📼 placeholder is now the real 90-second video (Google Drive). Same link is on slide 4 of the deck.
- **INTENT.md:** neighborhood at sign-up, Hide stores filter, the 4 Dressing room tabs (incl. Bag), route grouped by store.
- **Slides:** demo step 05 now ends at the shopping route + Google Maps.

## How the code is laid out

| Path | What it is |
| --- | --- |
| `docs/app/*.html` | One page per screen, plain HTML + JS, no build step |
| `docs/app/store.js` | `Trendie` helper object: Supabase client, auth, profile load/save, `readTaste()`, `shopSearch()` |
| `docs/app/ui.js` | `TrendieUI`: Win98 title bars, dialogs, taskbar/Start menu, sounds, icons |
| `docs/app/style.css`, `win98.css` | Theme (98.css trimmed to window/title-bar/status-bar/progress) |
| `docs/app/catalog.js` | Sample items + NYC store list + word matching (now the fallback only) |
| `docs/app/closet.html` | Lia's closet-doors animation. Chris's side left the animation alone |
| `supabase/functions/style-dna/` | Claude reads Pinterest → style profile |
| `supabase/functions/shop-search/` | SerpApi Google Shopping → real products |
| `supabase/schema.sql` | `profiles` table + row level security |
| `tests/` | Deno tests for both functions |

**Run the tests:** `deno test --allow-env --import-map tests/import_map.json tests/` (20 tests)

## Setup facts an AI needs (no secrets here)

- **Supabase URL:** `https://lvgcpwdzmqgsqnocoibt.supabase.co`. The publishable key in `store.js` is meant to be public. Row level security protects the data.
- **Supabase secrets** (dashboard → Edge Functions → Secrets): `ANTHROPIC_API_KEY`, `SERPAPI_KEY`. **Never put key values in the repo or in chat.** An old unused secret named `claude-key` may still exist and can be deleted.
- **Edge functions are deployed from the Supabase dashboard editor** (paste the repo file into the function's Code tab and deploy), not the CLI. Both have "Verify JWT with legacy secret" **OFF**, because each function checks the login itself with `getUser()`. If you change a function file in the repo, redeploy it in the dashboard too.
- **Auth:** Site URL = the live app URL. Redirects allowed for `https://gen-ai-lab-f26.github.io/trendie/**`. "Confirm email" is now **OFF** (Chris's call, Wed Dec 2 ~10 PM ET), so new sign-ups (outside testers, demo) go straight in with no email step: sign up → Style DNA screen → Find outfits. "Allow new users to sign up" is still on.
- **SerpApi free plan:** 250 searches a month. Each new vibe search = 1 search.
- **Caching:** GitHub Pages caches CSS/JS for about 10 minutes. The pages load `style.css?v=4`, `ui.js?v=4`, `store.js?v=5` and so on. **Bump the `?v=` number** when you change a shared file, or people see the old version.
- **How Chris pushes:** through GitHub's web upload, so commit messages are one line each.

## Open items / decisions

1. **Test end to end on the live site:** a real Pinterest board (public, and also a `pin.it` link), then a live search → real photos → add to bag → cart shows photos.
2. ~~Turn off "Confirm email" in Supabase before the demo.~~ ✅ Done Wed Dec 2 ~10 PM ET (checked after a reload: Confirm email off, sign-ups on). The "Email confirmed" page stays in place in case it's ever turned back on.
3. **Product Page** (`docs/index.md`) is drafted (Dec 1). Fill in the ⏳ parts (testers, checks, Claude cost, video link) from TEST_LOG once tests run.
4. **Test the Dressing room on the live site** with a real login: picks → Dressing room → open the curtains → pin a top + bottom + shoes on the board → Save as fit → Add outfit to bag; check the filters on real picks. (The doll and its cut-outs are gone, so there's no cut-out to check anymore.)
4a. ~~Add the `avatar` column~~ ✅ Done Dec 2 by Lia (`alter table public.profiles add column if not exists avatar jsonb;`, checked in `information_schema`).
4b. ~~**Delete the misplaced drafts:** `app/docs/app/closet-doors.html`, `docs/docs/app/signup.html`.~~ ✅ Deleted Thu Dec 3 ~11 AM ET (Chris). Checked first: nothing linked to either one, and the live sign-up page is `docs/app/signup.html`. Both are still in git history.
5. **TEST_LOG §4 "real failure":** the "0/3 checks failed" on Nov 30 ~11:36 AM was **not a bug**. Those were GitHub Pages builds *cancelled* because 3 commits landed within 40 seconds, and the next build succeeded. A real failure we fixed: catalog word matching treated "for" as matching "platform" and "mini" as matching "minimal". The fix was a stop-word list plus whole-word/plural matching (prefix match only for 5+ letter words), checked by re-running the same search.
6. **TEST_LOG:** add real cost per style-DNA run (token counts are saved in `style_dna.meta`) and the SerpApi searches used.
7. **Commit rule:** each person needs real commits on 2 different days per build week. Week 1 (Nov 24–30): Chris Nov 29 + 30, Lia Nov 29 + 30. **Week 2 (Dec 1–7): Chris has Dec 1 + Dec 2 ✅ done. Lia has Dec 2; she needs 1 more day (Dec 3–7).** (Checked on GitHub's commit history, Dec 2 ~8:45 PM.)
