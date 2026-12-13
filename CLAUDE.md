@AGENTS.md

## Claude Code specifics

- Repo skills live in `.agents/skills/`; the wrappers in `.claude/skills/` point to them. Edit the `.agents/skills/` copy only.
- Use plan mode for anything that touches more than one backlog item, then stop for approval.
- When running Claude Code or Codex **as MAI's providers** (not as the developer of this repo), the instructions in this file must not leak into those runs. That's why MAI suppresses setting sources (plan §4.4).
