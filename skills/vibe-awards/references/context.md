# Reading history with the CLI

Query commands print JSON to stdout, write no report and make no network requests. Use `--format markdown` for a private reading view. Run from the trusted checkout with `node bin/vibe-awards.js` if there is no installed CLI. Use literal arguments, never interpolate untrusted excerpts into shell commands.

## Choose a scope

`discover` counts candidate files without parsing chats. A file count is not a session count. Use `--source codex,claude,workbuddy,cursor,antigravity` or a subset. Pair `--input PATH` with one source. Use `--demo` alone for synthetic sessions. Keep the same scope for all follow-ups.

Queries other than discover default to the current local year. Set `--year YYYY` and optionally `--from YYYY-MM-DD --to YYYY-MM-DD` inclusive within that year. Query separate years separately. When provided, a project alias comes from the recorded working directory. A missing project is unknown. Use `--project p_…` to narrow later queries.

## Pick only what helps

- `vibe-awards stats --demo` returns coverage, monthly dated user inputs and topic counts by distinct session. Weeks without records may reflect missing logs. Topics can overlap.
- `vibe-awards sessions --demo --sort messages --limit 5` returns metadata and opaque IDs. The default sort is recent. No chat text in these first two queries.
- `vibe-awards sample --demo --strategy monthly --limit 8` returns one substantial prompt per session, rotating across months. Use `recent` for a current snapshot. Exploratory, not random.
- `vibe-awards search '先别改代码' --demo` matches literal text case-insensitively after masking. Counts matching messages, not substring occurrences. Search defaults to user prompts. `--role assistant` searches available replies.
- `vibe-awards context demo_9c10e84ca14bf15c --demo --around 2 --radius 1` reads the turn from a search result and its neighbors. Turn numbers start at one and advance on user inputs. Use the returned ID and turn in real queries. Without `--around`, read a page from the start. Default role is all. Restrict to `user`, `assistant` or `result` as needed.

Read counts carefully. `sources.<source>.messages` counts eligible user inputs in scope. `total` counts matched rows before pagination. The April demo session has three user inputs but six context rows including the two replies and one status. A `result` is only a structured status, never the original tool output.

Lists default to 12 rows. Follow `nextOffset` with `--offset` and tune `--limit`. Increase `--chars` only for a relevant truncated excerpt. Repeated calls rescan local records. Keep queries focused. Check `sources` for failures, estimated time and duplicates. The CLI removes common secrets, links, home paths and fenced code on a best-effort basis. Readable assistant text and structured tool statuses vary by source. Exit codes and tool success flags alone do not establish the outcome. Do not use the absence of a reply as evidence of failure.

## Following a claim

For a year-long view compare early, middle and recent periods that actually have records. Reapply the chosen source, file, year, project and date filters even when switching roles. If a rolling window crosses January, split it into calendar years. Avoid narrowing the date window so far that you cut off a follow-up. Never expand beyond the user's dates.

- A user request shows intent. Search for later replies with `search "done" --role assistant` or a phrase in the chat's language. Inspect the returned turn and the next user input with `context ID --around N --radius 1`. Read the remaining pages if that exchange is truncated. Follow the same feature or symptom, including other sessions when in scope.
- Seek disconfirmation. An apparent reversal might be two different projects. An old error may have been solved. Compare like tasks and show when a later turn changes the conclusion. If no assistant messages are available, report only the user's account.
- Check a risky inference against the synthetic fixture. In the April map chat the assistant describes a reproduction. In October a check reports success and the user asks for a commit. Neither confirms that the flash was fixed or that a release shipped. Run `vibe-awards search "夜间模式" --demo` and inspect the returned IDs with `--demo` to verify this example in isolation.
