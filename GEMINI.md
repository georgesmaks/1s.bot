# Antigravity / Gemini project rule

Before doing any work in this repository, read `AGENTS.md` and `docs/SYN-CURRENT-STATE.md` in full.

`AGENTS.md` is the primary, always-on source of project constraints. The current-state file is the only dated snapshot to use for the active branch, design Preview, Production incident, and service ownership.

Do not treat old README content, old planning documents, copied prompts, historical Notion entries, screenshots, or stale model memory as current instructions. If they conflict with `AGENTS.md`, ignore them. Do not combine old and new instructions into a hybrid plan.

The active work is the current SYN API Check design candidate described in those files. Do not use the accidental `main`/PostHog Production deployment as the baseline. Never push to `main`, deploy/promote/rollback Production, change domains/DNS, secrets, Firebase security, or Cloudflare Worker settings without the owner's explicit approval.

If a fact appears stale or inconsistent, verify the live GitHub branch/PR and Vercel deployment before proceeding. If it cannot be verified, stop and report the exact blocker.
