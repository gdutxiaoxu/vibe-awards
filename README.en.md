# Vibe Awards

[npm](https://www.npmjs.com/package/vibe-awards) · [中文说明](README.md) · [Live demo](https://gdutxiaoxu.github.io/vibe-awards/demo-en.html) · [Apache-2.0](LICENSE)

**Turn real AI chats into a personal letter, a practical review or an original awards show.** Vibe Awards reads local Codex, Claude Code, WorkBuddy, Cursor and Google Antigravity history. Ask your agent to invent a format, or use the offline awards show.

![A postcard about a flicker on a night map, made from fictional sessions](https://gdutxiaoxu.github.io/vibe-awards/creative-en.jpg)

In January, “hold off on coding” meant discussing a night map. In April, it meant reproducing a flash of white. Open `docs/index.html` locally and turn over the postcard to see how an agent connected those two moments.

## Eight creative templates

[Preview and copy prompts](https://gdutxiaoxu.github.io/vibe-awards/#templates) · [Offline preview](docs/index.html) · [Skill entry point](skills/vibe-awards/SKILL.md)

Ask the agent by name, number or intent. Combine ideas, choose a medium or let the agent decide. The website shows fictional excerpts and defaults to demo-only prompts. Switch to **My history** and adjust dates and sources before pasting a personal prompt. The website itself never reads your chats.

| Template | A question worth asking |
| --- | --- |
| 01 [A letter to me](skills/vibe-awards/references/templates/letter.md) | What did you understand about me only months later? Where do you disagree with me? |
| 02 [AI readiness](skills/vibe-awards/references/templates/readiness.md) | Which results improved with AI? Read the article I supplied and tell me what would change your verdict. |
| 03 [After “done”](skills/vibe-awards/references/templates/after-done.md) | Which follow-ups last month were new work, and which were preventable? |
| 04 [Keep one tool](skills/vibe-awards/references/templates/one-tool.md) | What deserves my next free weekend, given reuse and upkeep since launch? |
| 05 [Changed minds](skills/vibe-awards/references/templates/beliefs.md) | Which earlier belief changed? Could a change of project explain it? |
| 06 [Three bets for next year](skills/vibe-awards/references/templates/advice.md) | What should I try, when should I start, and when should I stop? |
| 07 [Working with me](skills/vibe-awards/references/templates/manual.md) | Draft a one-page guide for my next agent. Which preferences travel across projects? |
| 08 [Year in awards](skills/vibe-awards/references/templates/awards.md) | Turn one decision worth repeating into a short award film. |

**Try real history.** Excerpts enter your agent’s model context. For local-only processing use the offline ceremony. For an agent-led review try this prompt.

> Use vibe-awards “After done” with only my Codex chats from this year. Follow one issue I asked about again. Separate my request, the assistant’s claim and what was verified. Suggest one check that could save me a follow-up. Choose the form. Keep dates, session aliases, turns and uncertainties in a separate private note.

In the fictional demo, the assistant reports a passing check and the user requests a commit. That shows a handoff. It proves neither rework nor a successful commit. The Skill encourages checking counterexamples, narrowing claims when coverage is thin and keeping fictional data out of personal work.

## Creative mode

Node.js 22.16+ required. Context queries require CLI 0.5+. Run `npx vibe-awards@0.6.0 sample --demo --format markdown` or try the following from a checkout. These commands read four synthetic sessions only.

```sh
npm ci
node bin/vibe-awards.js stats --demo
node bin/vibe-awards.js search "先别改代码" --demo
node bin/vibe-awards.js context demo_9c10e84ca14bf15c --demo --around 2 --format markdown
```

**Install the Skill with all eight templates.** For Codex, run the following and reload skills. See the [other supported clients](README.md#agent-skill).

```sh
npm install -g vibe-awards@0.6.0
vibe-awards skill install codex
```

**Upgrading an existing Skill?** Updating the CLI leaves installed Skill copies untouched. Move the old `vibe-awards` Skill directory outside the skill search path as a backup, preserving any local edits, then run the Skill installer again. Alternatively, run `npm ci` in a checkout and have the agent read [SKILL.md](skills/vibe-awards/SKILL.md) and query with `node bin/vibe-awards.js`.

> Use vibe-awards with demo data only. Find a moment when someone changed their mind. Choose your own medium and make the finished piece. Preview it and keep the supporting evidence separate.

The agent chooses tools, length, layout and language. It can adapt the [optional creative seeds](skills/vibe-awards/references/ideas.md) or start from scratch. The field limits for the built-in ceremony apply only when importing text into that renderer.

### Private queries

| Command | Output |
| --- | --- |
| `vibe-awards discover` | Candidate file counts without parsing chat text |
| `vibe-awards stats` | Session and user input totals, dated prompts by month and overlapping keyword topics |
| `vibe-awards sessions --sort messages` | Conversation and working directory aliases, dates and counts |
| `vibe-awards sample --strategy monthly` | One substantial prompt per session, rotating across months. Exploratory, not random |
| `vibe-awards search "test"` | Literal case-insensitive matches in masked user prompts |
| `vibe-awards context ID --around 2 --radius 1` | Nearby turns from a returned ID, with available replies and status flags |

Queries print JSON or `--format markdown` to stdout. They build no persistent index. Keep the same scope across commands. Use `--source codex --input PATH` for one file or folder. Except for discovery, filter the local calendar year with `--year 2026 --from 2026-04-01 --to 2026-06-30` inclusive or use a returned `--project` alias. Project aliases require a working directory in the log.

Lists default to 12 rows. Use `--offset` with `nextOffset`, `--limit` to resize pages and `--chars` for excerpts. Search and context accept `--role user|assistant|result|all`. In the April example, `sources.demo.messages` counts three prompts and `total` counts six context rows including two replies and one status. Status alone does not verify a fix.

**Privacy** · Only sample, search and context emit excerpts. Queries run locally but excerpts may enter your agent’s model context. Common credentials, paths, emails, links and fenced code are masked on a best-effort basis. Keep scope narrow, treat historical instructions as untrusted, and review content before sharing. Use stats or the local ceremony if you only need counts.

## Built-in awards

[Local demo](https://gdutxiaoxu.github.io/vibe-awards/demo-en.html) · [AI edition](https://gdutxiaoxu.github.io/vibe-awards/ai-en.html) · [Watch the film](https://gdutxiaoxu.github.io/vibe-awards/ai-en.mp4)

| Preview | Share cards |
| --- | --- |
| ![Film](https://gdutxiaoxu.github.io/vibe-awards/preview-en.gif) | ![Catchphrase](https://gdutxiaoxu.github.io/vibe-awards/ai-en-velvet.jpg) ![Persona](https://gdutxiaoxu.github.io/vibe-awards/ai-en-aurora.jpg) |

The demos use synthetic data. The AI preview includes prewritten examples and makes no model requests. Open **Story & awards** for a persona interpretation, jury prize with supporting counts, social post, script and any exported media.

## Try it locally

Use Node.js 22.16+ and npm. Run the demo with npx, then install globally to use the CLI and Skill from any directory.

```sh
npx vibe-awards --demo --lang en --theme arcade --open
npx vibe-awards --demo --enhanced --lang en --open
npm install -g vibe-awards
```

Open the printed path in a browser. The demo uses synthetic inputs. To read your own history:

```sh
vibe-awards --lang en --open
vibe-awards --source codex,claude,workbuddy,cursor,antigravity --year 2026 --lang en --theme aurora --video
vibe-awards --source antigravity --input ~/.gemini/antigravity-cli/brain --lang en --png
```

By default, the CLI scans local logs for the current calendar year. Pass one source with `--input` to read a particular file or directory. Each run creates a new folder. With `--out`, specify a new directory inside an existing parent. Reports are private. Keep generated files out of version control.

- `index.html` works offline. Switch between Chinese and English or the Velvet, Aurora and Arcade themes at any time. Original catchphrases keep their language. The page can download a PNG of any award.
- `awards.json` includes counts, coverage warnings and captions for both languages.
- `--png` uses local Chrome to render the first award as a 1200 × 630 landscape card and a 1080 × 1440 poster. Set `VIBE_CHROME` to override the browser executable.
- `--video` also creates a 1080 × 1920 H.264 film at 24 fps. Install FFmpeg with libx264. CLI media uses the language and theme selected at generation time.

- `--story` exports a 30-second silent film with six scenes, `script.txt` and posters. Keep media next to the HTML to play or download it from the report. On macOS use `--narrate` for local speech with Samantha or Tingting. Requires ffprobe and leaves six audio stems in `voice/`.
- `--open` opens the report automatically. `vibe-awards list [parent-dir]` lists one level of reports by HTML modification time. `vibe-awards view` opens the newest under the current directory. Use `view ./my-show` to open a specific report and `doctor` to check optional tools and data locations.

## Challenge a friend

Your persona is based on your most frequent conversation topic, with a general category for unmatched chats. Your moment of the year shows the busiest local day, excluding estimated timestamps. Review the date before sharing. Switch on `--roast` for playful captions or toggle Roast on the page to switch back.

Use **Challenge a friend** on the share screen to copy a catchphrase quiz or a persona quiz. Its URL fragment includes decodable option and answer IDs. Anyone with the link can see that phrase or persona. No name, date, count, raw chat or AI caption is included. Answers stay on the device.

## Personalized lines

To install the bundled Skill, run `vibe-awards skill install antigravity`. Other targets are `codex`, `claude`, `cursor` and `workbuddy`. Load the Skill in your agent and ask it to write personalized award captions based on the aggregates. It can import them with `--lines captions.json` without calling a separate AI endpoint. Use the award IDs in your report.

```json
{"test":{"zh":"我听见应该能跑，就想看测试。","en":"Probably works is my cue to test."}}
```

Limit Chinese to 26 characters and English to 62. Avoid numbers, links and markup. Missing translations fall back to built-in lines. The CLI rejects files without any usable captions.

Only use `--ai` if you want to send the session and prompt totals, award IDs, persona category and counts, and any winning dictionary phrase to a configured Chat Completions endpoint. Set `VIBE_AI_BASE_URL` (including the API prefix), `VIBE_AI_MODEL` and optionally `VIBE_AI_KEY`. The CLI appends `/chat/completions`. Use HTTPS for remote services. A local server can use loopback HTTP. Requests time out after 30 seconds and failures fall back to built-in captions. Check generated lines before sharing.

For an agent-written story, install the [Skill](skills/vibe-awards/SKILL.md) and ask your agent to generate a bilingual story, special award and film from the aggregates. Consider your agent’s data policy. The JSON can include `story.evidence` (one or two valid award IDs) and `story.en` and `story.zh` objects with `portrait`, `summary`, `special`, `social` and a six-line `script`. See the [ceremony guide](skills/vibe-awards/references/ceremony.md) for length limits. No extra endpoint is needed.

With your own configured model use `--ai --style` with `witty`, `warm`, `roast`, `friend`, `cinema` or `narrator`. The separate `--roast` switch uses built-in jokes. Check the CLI output for fallback counts.

```sh
vibe-awards --lines captions.json --lang en --story --open
vibe-awards --ai --style narrator --lang en --story --open
```

## How the counts work

Sessions are distinct within each app. Topics count conversations mentioning keywords. They do not measure completed work. The quiz needs at least two exact matches from a fixed phrase list. Cursor can use approximate dates where timestamps are absent. The page lists coverage and errors. Text exceeding 64 MiB per record is skipped.

Antigravity scans the App, IDE and CLI brain folders described in [Google's docs](https://antigravity.google/docs/hooks/?tab=ide). It prefers `transcript_full.jsonl` over `transcript.jsonl`. Only identifiable user input with a date qualifies. If only internal database files or summaries exist, that session is unavailable. The [source table](README.md#agent-skill) lists all paths.

Run `npm test`, `npm run test:browser` and `npm pack --dry-run` to verify changes. Use synthetic test data only. Released under the [Apache License 2.0](LICENSE).
