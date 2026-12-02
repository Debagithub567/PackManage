<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## PackManage milestone workflow

- Respect the stage boundary authorized in the current user request.
- After each independently functional milestone: run a basic check, review the
  changes, create a focused conventional commit, and immediately push `origin main`.
- Preserve history. Never reinitialize Git or force push.
- Never track credentials, `.env.local`, `node_modules`, `.next`, or local artifacts.
- Keep the hackathon implementation simple. Final visual frontend comes from
  ChatGPT Work; use `docs/frontend-integration.md` and shared types for integration.
