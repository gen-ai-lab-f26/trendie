# AGENTS.md: rules for your coding agent

Your agent reads this file first. Keep it short and current.

## Project

- **What this builds:** Trendie, a 90s/Win98-styled shopping app for NYC students. It reads your Pinterest once ("style DNA" via Claude), then finds real, buyable items near NYC (Google Shopping via SerpApi) and plans a shopping route.
- **Start here:** `CHANGELOG.md` has the full history, setup facts and open items.
- **Who it's for:** see `INTENT.md`
- **Stack:** static HTML/JS in `docs/app/` (GitHub Pages, no build step), Supabase (auth + `profiles` table + Deno edge functions `style-dna` and `shop-search`), Claude API, SerpApi
- **Product Page:** `docs/index.md`, plain Markdown that GitHub Pages turns into the team's public page. Fill it only with facts from `INTENT.md` and `TEST_LOG.md`, and leave a [bracket] where the team has no answer yet.

## Commands

- **Install:** nothing for the site. Tests need Deno.
- **Run:** `cd docs/app && python3 -m http.server 8765`, then open http://localhost:8765 (logins and search hit the real Supabase project)
- **Check:** `deno test --no-check tests/style-dna.test.ts` and `deno test --import-map tests/import_map.json tests/shop-search.test.ts`

## Rules

1. **Plan first.** Before changing more than one file, propose a short plan and wait for a yes.
2. **Small changes.** One change at a time, small enough to explain in a sentence.
3. **Explain it.** Say what changed, why, what could break, and how you checked it.
4. **Check your work.** Run the checks and record the results in `TEST_LOG.md`. Never invent a result.
5. **No secrets in code.** API keys live only in Supabase Edge Function secrets (`ANTHROPIC_API_KEY`, `SERPAPI_KEY`). Never in the repo, the browser or chat.
6. **Ask before acting on the world.** Don't send messages, spend money or publish anything without a person's OK.
7. **Stop when stuck.** If a fix fails twice, stop, say what failed, and ask before trying a third way.
