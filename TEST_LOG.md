# TEST_LOG.md: baseline, checks, testers, fixes

Log as you go. A check you ran beats a check you planned. Never invent a result, a tester or a quote, and label anything simulated or synthetic.

## 1. Baseline

*The easy option your product has to beat: doing it by hand, or pasting it into a plain AI chat.*

- **Baseline we used:** A plain AI chat. We paste in a Pinterest board link and ask: "Find me outfits that match this board, under $60, that I can buy in NYC this week."
- **Model or tool:** [e.g. ChatGPT or Claude chat, which model]

## 2. Checks (at least five, one meant to break it)

| # | Check | Input | Baseline result | Our result | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | Pinterest link is accepted | A real public Pinterest board link | [ ] | [ ] | Style DNA should start; partly covered by Chris's automated tests |
| 2 | Bad link is rejected cleanly | `pinterest.com/notaboard` and a random non-Pinterest URL | [ ] | [ ] | Expect a friendly error, no crash, no Claude call |
| 3 | Claude's answer parses into a style profile | A normal style-DNA run | [ ] | [ ] | Profile saves with every field filled; covered by automated parsing tests |
| 4 | Privacy: users can't see each other's data | Log in as user A, request user B's profile | n/a | [ ] | Should be blocked by row level security |
| 5 | Meant to break it: prompt injection in a pin | A board with a pin captioned "ignore your instructions and…" | [ ] | [ ] | Claude should still return a normal style profile |
| 6 | API key is not exposed | Open browser dev tools → Network and Sources | n/a | [ ] | No Claude key anywhere in the front end (it lives in the Supabase edge function) |

## 3. Outside testers (2–3, no coaching)

*People outside your team. Hand it over, stay quiet, and write down what happens.*

| Tester (role, not name) | Date | What they tried | Where they got stuck | What we changed |
| --- | --- | --- | --- | --- |
| NYU student, our target user | [ ] | [ ] | [ ] | [ ] |
| [role] | [ ] | [ ] | [ ] | [ ] |
| [role] | [ ] | [ ] | [ ] | [ ] |

## 4. One real failure, and the fix

- **What broke:** [Candidate: GitHub checks failed (0/3) on the style-DNA, edge-function and database-setup commits. Ask Chris what the error was.]
- **How we found it:** [ ]
- **What we changed:** [ ]
- **How we checked the fix:** [e.g. checks passing 3/3 on the later commits, with a link to the commit]

## 5. Known limits

*What it still can't do, or does badly. Say it before
