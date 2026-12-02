---
name: daily-sheet-export
description: "Temporary daily, semi-manual export of the Fitness jurnal into the coach's Google Sheet (from 2026-11-20, about a week)"
metadata:
  node_type: memory
  type: project
  originSessionId: df0e7ff0-cb51-4da5-85fd-2aa453398762
  modified: 2026-11-24T16:33:06.774Z
---

From 2026-11-20, for about a week, Jonathan asks an agent once a day (at the end of the day, in this session or a fresh one) to copy new entries from the Fitness jurnal (via the jurnal MCP) into the coach's sheet. The sheet's rules, cell map and `sheet.py` are in `~/notes/areas/fitness/` (CLAUDE.md there). It's a stopgap until the app's own Sheet export (release 2.2, see [[v2-requirements]]).

- Export the **Fitness** jurnal only, never Habits.
- Dry run first: read the entries, read the Day tabs, list only what's missing, with calorie estimates in column J, and write only after he approves. The sheet's existing contents are the record of what's been done: skip lines already in it, and never overwrite a filled cell without asking.
- Leave out context lines that aren't food or activity (e.g. "got Briana's plan", "porch, sun, planned my tasks"). He said so on 2026-11-20.
- Exported through 2026-12-01 evening: every app line up to the 19:20 ice cream (done 2026-12-01; wings in Day 13 SECOND MEAL, ice cream in the SNACK at row 60), plus clarification lines he gave in chat, which were also appended to the app on Nov 28/29/30 (skip those next time). Nov 24 lunch is unknown; he chose to leave it blank, so that day's total is "~1,430 + ?". Photos are fetched with `get_photo` (it may need `/mcp` reconnect after deploys).
- Naps stay out of the Activity Log. A whole-day calorie estimate he gives goes in that day's first-meal Journal (B18/J18); items logged that day then get no J value of their own, so they don't read as extra (Day 5).
- MCP servers in this checkout (2026-11-24): `jurnal` uses a read-only token; `jurnalrw` uses a read+entries token, for writing back to the app. On 2026-12-01 evening `jurnalrw` rejected its Authorization header (token needs updating, then `/mcp`); read with `jurnal` meanwhile. Nov 23's Diet log has a line added 2026-11-24 with his whole-day note; it's already in the sheet (Day 5 B18), so skip it.
- Kirkland canned chunk chicken breast (12.5 oz can) is about 210 kcal per can (label: 3.5 servings x 60). Use that from 2026-12-01 on; he said not to correct earlier cells, which used about 300.
- Workout entries (plan notes and logged sessions, e.g. the Dec 1 Upper Body plan and the 18:59 card transcription) stay out of the sheet, Activity Log included; he handles workouts in another conversation.
- Coding goes in the Activity Log as "Coding at standing desk", Low.
- He doesn't log water: a meal with no drink logged means water. Salt and pepper don't count. Nov 26 (Thanksgiving) and Nov 27 (concert) were untracked; he put them down as "probably 3,000+" each.

**Why:** he wants to do it semi-manually for a while before building anything.
**How to apply:** don't build automation for it (a `sheet-sync.json` ledger, a `/sheet-export` skill) unless he asks. He liked those ideas but turned them down for now.
