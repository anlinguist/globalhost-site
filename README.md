# globalhost-site: the globalhost.ai landing page

The public page at `https://globalhost.ai/` (the apex; the factory's ADR-0007: "the apex can be a landing page"). It says what globalhost is, and has a contact form. A Cloudflare Worker (`globalhost-site`) serves static files and one endpoint:

```
visitor ── globalhost.ai ──▶ site Worker ──▶ static assets (dist/public)
                               │  POST /api/contact
                               ├──▶ Turnstile siteverify (spam check)
                               └──▶ Cloudflare Email Service ──▶ the owner's inbox
```

The Worker holds no factory credential and reaches nothing else of the factory: no GitHub token, no MCP grant, no service binding. It stores nothing.

| Request | Answer |
|---|---|
| `www.globalhost.ai/*`, or plain http | 301 to `https://globalhost.ai` (same path and query) |
| `GET /` | `index.html`; or `index.md` for a client whose `Accept` lists `text/markdown` and not `text/html` |
| `GET /index.md`, `/llms.txt`, `/robots.txt`, `/sitemap.xml` | the text copies and crawler files |
| `GET /api/contact` | `{ "sitekey": … }` for the form, or `null` until the form is configured |
| `POST /api/contact` | takes a message (below) |
| `GET /api/health` | `200 {"commit":"<sha>"}`, the commit the factory's release job deployed (`GLOBALHOST_RELEASE_COMMIT`); `503` on a deploy that didn't set it, so a hand deploy never looks like a factory release |

In a pull request's preview (`GLOBALHOST_PREVIEW=1`, set only by `previews.vars` in `wrangler.jsonc`) the Worker answers on the preview's own host without the redirect, every response says `noindex, nofollow`, and the form is off: a preview has no email binding and no secrets.

Brand: Ghost's mark, palette and type (the factory repo's `docs/BRAND.md`), with "globalhost" as the name the page is about. The images (`og.png`, the icons, the two marks) are rendered from `brand/` at build time.

## Written to be found and quoted

The page is one static HTML file with no script needed to read it. What it does for search engines, answer engines and AI agents, with the structural ones held by tests in `test/page.test.ts`:

- One `h1` and an opening sentence that define globalhost; section headings phrased as the questions people ask ("What is globalhost?", "How is globalhost different from localhost?"), each answered in its first sentence.
- A comparison table and a numbered list, which answer engines lift cleanly.
- JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `WebPage` + `FAQPage`). Every FAQ answer in it is word for word the visible answer.
- A Markdown copy (`/index.md`, also served at `/` by content negotiation) and `/llms.txt`. Both send a `Link: rel="canonical"` header naming the page.
- `robots.txt` allows every crawler (with `Content-Signal: search=yes, ai-input=yes, ai-train=yes`) and names the sitemap. The zone's bot settings must stay as they are for this to matter: AI-bot blocking and the managed robots.txt are off.
- No web fonts and no third-party requests on load (Turnstile loads only when a visitor reaches for the form). The page, its styles and its script are under 40 KB together.

**When you edit the page's words**, edit `public/index.html`, its JSON-LD, and `public/index.md` together (the tests fail if they disagree), and move `dateModified` and the sitemap's `lastmod` to the day of the edit.

## The contact form

`POST /api/contact` takes JSON `{ name, email, message, token }` from the page's own origin only. In order: the `Origin` must be `https://globalhost.ai`; the body is at most 16 KB of JSON with exactly those fields; `email` must match a strict ASCII pattern (it becomes `Reply-To`); `name` and `message` go through `src/sanitize` (a copy of the factory's sanitizer); the Turnstile token must verify and must have been issued to `globalhost.ai`; then one plain-text email goes to `CONTACT_TO` from `contact@globalhost.ai`.

A visitor's text is untrusted. It reaches only the email's body, subject (one sanitized line, the sender's name) and `Reply-To`; the email ends with a line saying so. The Worker's log lines carry an outcome and an Email Service error code, never a name, address or message. Cloudflare's own Email Service activity log keeps each message's metadata, the subject included.

There is no hidden honeypot field: autofill can fill one in, and a real message would be dropped while the page said it was sent. A request either sends or fails out loud.

There is no rate limit beyond Turnstile (one solved challenge per message) and Email Service's own per-zone limits.

Every request, static files included, runs the Worker (`run_worker_first`, so the headers are always set), and counts toward the account's Workers Free daily request allowance, which the preview router, MCP and app Workers share.

## Release and previews

The factory does both (`anlinguist/globalhost`, ADR-0035). The release uploads and deploys a new version of the code, assets, variables and bindings. It doesn't touch routes or custom domains: after changing `routes` in `wrangler.jsonc`, the owner runs `npx wrangler@4.162.0 deploy` once by hand.

- **Release:** a merge to `main` runs `.github/workflows/globalhost-release.yml`: build, upload, deploy, then wait for `/api/health` to report the merged commit. If it doesn't, the version that served before is deployed again.
- **Preview:** each pull request gets `https://globalhost-site-web-pr-<n>.globalhost.ai`, behind the owner's login, deleted when the PR closes. It runs on a separate Worker, `globalhost-site-preview`, with only what `previews` in `wrangler.jsonc` declares.

The two secrets (`TURNSTILE_SECRET`, `CONTACT_TO`) are set once on the production Worker by the owner with `wrangler secret put` and carry over from release to release. The Turnstile sitekey is public and lives in `wrangler.jsonc`. The Access bypass for `www` is the factory stack's `site: on`.

To retire the page: `npx wrangler@4.162.0 delete`, then `site: off` in the factory stack.

## Develop

```
npm ci
npm run typecheck
npm run build
npm test
```

Dependencies are pinned exactly (`.npmrc` sets `save-exact`), and the lockfile is committed.

The Worker redirects every host but `globalhost.ai` to production. To see the page with `npx wrangler dev`, put `GLOBALHOST_PREVIEW=1` in an untracked `.dev.vars`; or open `dist/public` with any static file server.

Tests run in Node against `public/` with a fake assets binding, a fake email binding and a fake `fetch` for siteverify (`handle(request, env, deps)` is exported); no miniflare. `src/sanitize` is a copy of the factory's sanitizer (`anlinguist/globalhost`, `packages/sanitize`; its `NOTICE` carries the upstream MIT license), with its tests under `test/sanitize`.
