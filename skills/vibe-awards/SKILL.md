---
name: vibe-awards
description: Generate a private Vibe Awards coding recap from local Codex, Claude Code, WorkBuddy, Cursor or Google Antigravity chats. Use for AI coding Wrapped, 年度编程颁奖典礼, 年度口头禅, share cards or an awards video.
---

# Vibe Awards

Use the installed `vibe-awards` CLI. In a source checkout with dependencies installed, `node bin/vibe-awards.js` is equivalent. If neither exists, ask for the intended local package or checkout. Do not auto-install an unverified package.

- For a preview use `vibe-awards --demo`. For a personal ceremony use `vibe-awards`, which reads all five supported agents for the local calendar year. Respect any narrower request using `--year YYYY` and `--source codex,claude,workbuddy,cursor,antigravity`. For a supplied transcript use one source and `--input PATH`.
- Run in a private writable directory. Omit `--out` for a fresh folder or pass a new path with an existing parent. Keep generated reports out of public source control.
- For images add `--png`. For the silent 15-second film plus both posters add `--video`. Rendering requires Chrome and the film also requires FFmpeg. If media export fails, check which reports and media actually exist before retrying.
- Read only the resulting aggregate `awards.json` to summarize the result. Link local outputs, note missing sources, skipped records and approximate dates. A phrase award is based on a fixed dictionary. Topic matches cannot establish completed work.
- Share cards are anonymous by default. Keep the report local unless the user separately requests publication to a named destination.

## Language, design and personalized captions

- Use `--lang en` for English or `--lang zh` for Chinese. Use `--theme velvet` (gold), `--theme aurora` (silver), or `--theme arcade` (pixel art). The page can switch later. Choose these flags before rendering media.
- When the user requests AI-written captions, first generate a local report without media. Use only the award IDs, fixed phrases, counts and units from `awards.json`. Write one witty first-person line in each language per award, riffing on the user's strongest patterns. Keep the joke kind. Avoid names, links, numbers, markup and claims about completed work.
- Save a private UTF-8 JSON object keyed by award ID, e.g. `{"test":{"zh":"我听见应该能跑，就想看测试。","en":"Probably works is my cue to test."}}`. Limit Chinese to 26 characters and English to 62. Run again with the same selection, a fresh output path, `--lines FILE` and the requested media flags. Verify `lineSource` in the final report. Data can change between scans.
- Use `--ai` only if the user asks to send the award aggregates and dictionary phrase to their configured model endpoint. Never include credentials in arguments or responses. A fallback warning means some captions use built-in text.

## Social features

Use `--roast` for requested playful roasts. The switch is reversible and keeps the original captions. The persona is playful topic matching. The moment is the busiest local calendar day with known timestamps. Flag the date if the user plans to share it. Friend challenges are created by the user from the share screen and contain decodable quiz and answer IDs. Never send a challenge or publish a report automatically.
