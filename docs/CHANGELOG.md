# Changelog

A record of all versioned releases. For planned work and known issues, see @docs/BACKLOG.md.

---

## [0.7.6] — 2026-12-21

### Changed
- [user] YP-58: Refreshed Habit Loop and Mordovorot case statistics and added dated release, merged pull request, and ticket-note totals for CheckLister (PR #59).
- [meta] YP-58: Require checking and refreshing all case statistics with every deck content update.

## [0.7.5] — 2026-12-21

### Changed
- [user] YP-51: Updated the English and German deck to describe template sync and calibrated Codex model selection, and put the debrief before release (PR #57).

## [0.7.4] — 2026-12-20

### Changed
- [meta] YP-55: Tagged six historical notes, regenerated the knowledge index, and resolved the December checkup finding (PR #56).

## [0.7.3] — 2026-12-20

### Added
- [meta] YP-45: Local deck smoke tests record selected slide transitions and fragment steps, report unmatched Auto-Animate elements, and produce PNG frame strips and an MP4. Live Chrome capture and session delivery are pending verification (PR #53).

## [0.7.2] — 2026-10-26 (PR #46 merged)

### Added
- [meta] YP-35: research on recording slide motion for review, with the decision in ADR-0003. Every PR touching `deck/src/` or `deck/css/` gets an Auto-Animate "unmatched" probe and frame strips the agent reads. An MP4 of the touched slides is sent to the session (not attached to the PR). Output goes in the job scratch folder or a gitignored `.recordings/`, with intermediates deleted at once. Notes in `docs/knowledge/notes/YP-35.md`; implementation is tracked separately in YP-45 (PR #46 shipped the research only)
- [meta] YP-35 debrief: quick, no workflow changes

## [0.7.1] — 2026-10-26 (PR #44 merged)

### Changed
- [user] YP-43: the case numbers are recounted on 26 October. Mordovorot now shows 44 releases, 118 merged pull requests and 43 ticket notes; Habit Loop is unchanged. The exact counting method is in `docs/knowledge/notes/YP-43.md` (PR #44)
- [meta] YP-43 debrief: quick, no workflow changes

## [0.7.0] — 2026-10-26 (PR #42 merged)

### Added
- [user] YP-40: share button. At the right end of the top-right controls, it offers "This slide" and "From the start", both keeping the language and the section toggles. The link goes to the system share sheet where the browser has one, is copied with a "Link copied" note elsewhere, or is shown selected to copy by hand when neither works (PR #42)
- [meta] YP-40 debrief: quick, no workflow changes

## [0.6.0] — 2026-10-26 (PR #41 merged)

### Added
- [user] YP-33: section toggles. Each section in the menu has a switch, all on by default. Clicking through (keys, clicker, swipe, arrows) skips switched-off sections both ways, while the contents slide, the menu, bookmarks, the overview and the progress bar still open them. The choices are carried in the link (`?skip=cases+limits`, next to `?lang=`) and updated in place. The right arrow is disabled when nothing that is on lies ahead (PR #41)
- [meta] YP-33 debrief: as expected, no workflow changes; a share button for the tailored link is ticketed as YP-40

## [0.5.3] — 2026-10-26 (PR #39 merged)

### Changed
- [app] YP-38: `deck/index.html` is no longer committed: it is gitignored, the Pages workflow builds it with `tools/build_deck.py` and publishes `deck/` without `src/`, and the deck tests build the page themselves. `build_deck.py --check` is gone. After pulling, run `python3 tools/build_deck.py` once to open the deck from a clone (if the pull refuses over a local `deck/index.html`, run `git checkout -- deck/index.html` first) (PR #39)
- [meta] YP-38 debrief: quick, no workflow changes

## [0.5.2] — 2026-10-26 (PR #37 merged)

### Changed
- [app] YP-36: the deck's slides are written once, in per-section sources under `deck/src/`; `tools/build_deck.py` generates `deck/index.html` from them (byte-identical apart from a "generated" comment), and a test fails when it is out of date. The example section's branch diagram, step chips and switch panel live once in `deck/src/parts/` (PR #37)
- [meta] YP-36 debrief: say which file a size goal applies to; next, build `deck/index.html` in CI instead of committing it (YP-38)

## [0.5.1] — 2026-10-25 (PR #34 merged)

### Changed
- [user] YP-32: in the example, the switch panel's purpose is three bullets, and the middle one says the flag turns on "after release" until the debrief's last click: WU4 merges, "from 0.53.0" takes its place, then the switch turns on (PR #34)
- [meta] YP-32 debrief: research tickets for recording animations during review (YP-35, yab-dev#28) and for disabling the skill router (yab-dev#27)

## [0.5.0] — 2026-10-24 (PR #31 merged)

### Added
- [user] YP-28: night mode for the presentation. It follows the device's light or dark setting, and a button next to full screen switches it on the current slide; the choice is remembered in the browser. The colours follow Habit Loop's dark theme, and the app screenshots get a thin frame at night (PR #31)
- [meta] YP-28 debrief: requests that arrive mid-ticket are ticketed but not started until the current ticket ships or waits on the user; queued trivial tickets ship together on one branch and PR

## [0.4.5] — 2026-10-24 (PR #30 merged)

### Changed
- [user] YP-29: the cases come in the order Habit Loop, Mordovorot, CheckLister, and their numbers are counted again on 24 October 2026 (PR #30)

## [0.4.4] — 2026-10-24 (PR #27 merged)

### Added
- [user] YP-26: the Mordovorot case slide links to the game itself, to play in the browser, not only to its code (PR #27)

## [0.4.3] — 2026-10-24 (PR #25 merged)

### Changed
- [user] YP-24: the "What YAB is" slide says YAB gives AI agents a structured way of working, instead of a team's way of working (PR #25)

## [0.4.2] — 2026-10-23 (PR #23 merged)

### Changed
- [user] YP-22: the presentation drops the "CheckLister also ran on Codex" slide, since Runtimes and tools already covers Codex; its Codex point now ends with "(checked on CheckLister)". The Python 3.11 point is gone from Runtimes and tools (PR #23)

## [0.4.1] — 2026-10-23 (PR #21 merged)

### Fixed
- [user] YP-19: the German brief slide fits the shared story height, so the step labels no longer jump between the brief and the analytics slides in German (PR #21)

## [0.4.0] — 2026-10-23 (PR #20 merged)

### Changed
- [user] YP-18: the presentation's example shows that YAB is loosely trunk-based. The plan states the rule and its two principles (units small enough to review in one sitting; unfinished parts behind a switch until the last unit ships). From WU0 on, a branch diagram stays at the top: one branch per work unit leaving main at an angle, its commits as dots, merged back where the next one forks, each label linking to its Habit Loop pull request. The debrief shows what was noted, learned and changed in the workflow; its last click merges WU4, then turns the switch on. Runtimes and tools adds branching: other models work but cost more, trunk-based is recommended (PR #20)
- [non-user] YP-18: the WU4 regression flash now also fires when WU4 is reached from WU3 (reveal.js pins auto-animated colours); the switch reads one state at a time to screen readers; deck tests for the diagram, debrief and limit (PR #20)
- [meta] YP-18: in the review loop, visual ideas get the user's sketch or two or three rough mock-ups before implementing (PR #20)

## [0.3.1] — 2026-10-23 (PR #17 merged)

### Changed
- [user] YP-16: the core values now read as a chain — a safe space to think, understanding before decisions, and the human stays in charge (PR #17)
- [meta] YP-16: trivial changes start with the ticket and a branch from the latest `origin/main`, before any file is touched (PR #17)

## [0.3.0] — 2026-10-22 (PR #15 merged)

### Changed
- [user] YP-14: the presentation's example now shows its feature switch from the first work unit on, beside the story, with what it is for; it stays off until the retrospective has been shown, then turns on. The title slide shows YAB on its own with the full name below it, and the analytics slide asks its question right under the title (PR #15)
- [non-user] YP-14: switch panel with stable Auto-Animate ids (the switch labels included, so they no longer fade in on every slide), shared `.subtitle` style, shorter German analytics copy so the slide keeps the shared story height, deck tests for all of it

## [0.2.1] — 2026-10-22 (PR #13 merged)

### Added
- [test] YP-12: deck test for the theme's colour contrast — 4.5:1 for text, 3:1 for arrows, list markers and progress bar exempt as decoration (PR #13)

## [0.2.0] — 2026-10-22 (PR #10 merged)

### Added
- [user] YP-2: animated YAB presentation deck in EN and DE, published on GitHub Pages at https://lutsenko-yuriy.github.io/yab-promo/ — six sections (purpose, core values, the HAB-202 example, cases for Habit Loop, CheckLister and Mordovorot, plans for the future, get YAB), a section menu with the current section beside it, full screen, offline use from a clone, and a hint to turn phones sideways (PR #10)
- YP-2 WU1: presentation deck foundation — contents slide, five section openers, EN/DE switch that keeps the current slide, full-screen button, Habit Loop theme, vendored reveal.js 6.0.2, deck structure tests in CI (PR #6) [wip]
- YP-2 WU2: Purpose section — what YAB is, the ticket lifecycle with its skills, human approval gates, and how lessons feed back into the workflow, in EN and DE (PR #7) [wip]
- YP-2 WU3: HAB-202 example story — the plan, each work unit on one animated track between the brief/analyze/plan and debrief steps, the inserted correction, the audit catch, the kill switch, live review and the retrospective, in EN and DE (PR #8) [wip]
- YP-2 WU4: HAB-202 brief and analytics slides before the plan, the track growing from the workflow steps to the work units (revealed on one click) with dividers between its phases, in EN and DE (PR #9) [wip]

## [0.1.0] — 2026-10-21 (PR #4 merged)

### Added
- [meta] Claude Code onboarding guide for new teammates (ONBOARDING.md)
- [meta] Debrief: clearer launch instructions in README; feature branches no longer track main

<!-- This file is maintained by the Product Owner agent.
     New sections are prepended after each merged PR in the format:

## [X.Y.Z] — YYYY-MM-DD (PR #N merged)

### Added / Changed / Fixed
- ...
-->
