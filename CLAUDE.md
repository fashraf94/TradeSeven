# CLAUDE.md

Before any task, read `docs/BUILD_RULES.md` — it is binding.

For the League Tournament build, follow the reading order in `docs/README.md`.

`.claude/settings.json` blocks some actions outright (merging, pushing to `main`, throwing away uncommitted work, reading secret files, stopping processes by name) and makes Claude Code ask the founder before others (editing a fenced file, deploying, deleting a player's data with `--go`), because those can't be undone or need the founder's yes. If one is blocked, stop and say so instead of working around it.
