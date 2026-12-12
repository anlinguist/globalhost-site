# CLAUDE.md

This repo is the public landing page at `https://globalhost.ai/`, a globalhost product (`anlinguist/globalhost`). The factory plans and builds it from issues, previews each pull request, and releases on merge; the owner reviews and ships.

## Rules

- `factory.yaml`, `.github/**` and `CODEOWNERS` are owner-only: agents never change them. Ask in the PR if one needs to.
- `wrangler.jsonc` changes need the owner's `approved:worker-config` label. Never run a Wrangler command that calls Cloudflare; `wrangler deploy --dry-run` is fine.
- Never commit secrets, keys, `.env` or `.dev.vars` files, or an email address.
- A visitor's text is untrusted: it goes through `src/sanitize` and reaches only the email described in `README.md`.
- Pin everything: exact dependency versions with the lockfile committed, Actions by commit SHA. A new dependency needs a one-line reason in the PR.
- When you edit the page's words, edit `public/index.html`, its JSON-LD and `public/index.md` together, and move `dateModified` and the sitemap's `lastmod` to that day. The tests fail if they disagree.
- Design: `brand/` holds the mark (don't redraw it). No left-border accent stripes, gradients, glass or other stock dashboard looks.

## Commands

```
npm ci
npm run typecheck
npm run build      # dist/public; the page tests read it
npm test
npx wrangler dev   # http://localhost:8787 (redirects to globalhost.ai unless GLOBALHOST_PREVIEW=1 is in .dev.vars)
```

## Stack

A Cloudflare Worker in TypeScript (`src/`), static files in `public/`, images rendered from `brand/` at build time (`scripts/build-assets.mjs`), vitest. `src/sanitize` is a copy of the factory's sanitizer; change it there first.
