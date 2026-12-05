<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Aarohan 3.0 project rules

- Read `README.md` first. Tokens in `src/styles/tokens.css` are owned by Ludo (design); replace the file, don't edit names.
- Never hardcode URLs, emails, UPI IDs or keys. Use `src/config/env.ts` or the `settings` table.
- Never put phone numbers, emails or gender on public pages. Gender is private.
- POC/admin access is enforced with Appwrite row permissions, never only in the UI.
- Don't run `scripts/` against Appwrite from CI or the build.
- Teams are on hold. No team UI.
