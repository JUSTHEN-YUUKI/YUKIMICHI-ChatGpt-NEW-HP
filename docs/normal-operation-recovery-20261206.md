# Recovery verification notes (2026-12-06 JST)

This change is based on the latest form-restoration commit 4890a6e0c0eb50e952c5a3193a6210aa47a11de9 (PR #31), which is ahead of main 1167b27ff36f58a1bf02b1776037fdf6b8d29d5b. The baseline form changes are retained.

## Cause supported by source

lib/maintenance.ts previously treated every Production value other than off, including undefined/false/0, as maintenance. Preview defaulted to maintenance without MAINTENANCE_PREVIEW_SITE_ENABLED=on. Old recovery documents still instructed persistent on and source locking. This change removes those defaults and makes on the sole explicit site-stop value. The historical source lock was already false in the latest baseline.

The four public production URLs were directly fetched and returned maintenance HTML with HTTP 503. Current Vercel environment values and deployed SHA cannot yet be read: the connected account cannot access justhen-yuukis-projects. Therefore the exact triggering deployed value/flag is not established. Do not claim a particular variable was changed or that restoration is live.

## Security changes

The lockfile initially reported Critical 1 and Moderate 7. cross-spawn 7.0.6 has Windows command/argument-injection advisories; there is no verified attack path from a public request to a Windows batch process in this app. The build audit gate still requires correction. Pin its fixed 7.1.1 via override. Update Next.js and its matching ESLint config from 15.5.28 to the official security patch 15.5.29. No major upgrade or unrelated dependency refresh. The revised lockfile reports Critical 0 / High 0 / Moderate 6, all remaining paths in development lint tooling.

Sources:
- https://github.com/advisories/GHSA-ghv9-86vm-4v8m
- https://github.com/advisories/GHSA-w3gc-668g-rf8f
- https://nextjs.org/blog/november-2026-security-release

## Static security review (not a completed Codex Security scan)

Reviewed middleware, inquiry/status/runtime API, SMTP configuration and delivery helpers, body parser and quota, public layout, production admin gate, and deployment build scope. Runtime patch checks, same-origin JSON/size validation, honeypot, bounded local rate limit, HTML escaping, STARTTLS/certificate validation, fixed sender and notification recipient, restricted preview recipients, non-sensitive SMTP logs, security headers, production admin 404, environment ignores, and current dependencies remain protected. No request/cookie/query bypass was added.

The formal Codex Security launch timed out after 300 seconds before a scan identity was returned. There was no independent reviewer. Vercel Firewall, shared IP limits, preview protection, deployment runtime and current server logs are unverified without target access.

## Functional gaps in the supplied baseline

There is no database client, database persistence call, or durable server-side deduplication in the current inquiry handler. It sends an administrator SMTP message followed by a fixed customer acknowledgement; it does not persist a DB record. Do not claim storage, recovery after failed admin mail, or durable duplicate prevention. There is no CAPTCHA integration in the inspected active form/API. Its existence in platform settings is unverified. Main-site language UI is disabled by the pre-existing multilingualUiEnabled flag; preserve existing translations and navigation rather than silently adding a new UI.

Tests use a mocked SMTP transport: acceptance/failure paths are independent of real inbox delivery. No customer or administrator mail has been sent by the automated tests.

## Checks recorded during preparation

The final 34-test run passed under Node 24.22.1, including the two additional middleware routing tests and mocked SMTP success/failure paths. npm audit --audit-level=high passed with Critical 0 / High 0 / Moderate 6. Default system Node 24.16.0 was correctly rejected by the prebuild guard; a local 24.22.1 runtime is available for the final checks. No guard was removed or weakened.

A fresh checkout runs type checking before next build in vercel.json. Add next typegen before tsc so generated Next declarations exist; this preserves type checking rather than ignoring missing declarations. The installed 15.5.29 CLI exposes this supported command.

Final local build completed successfully under Node 24.22.1 / Next 15.5.29 (27 generated pages). next typegen plus tsc --noEmit passed. ESLint had no errors and retained seven existing warnings in unchanged files (fonts, img, unused declarations). Explicit-maintenance HTTP checks passed 31 blocked checks plus 22 Yahoo compatibility checks and robots=200.

Normal-operation HTTP verification passed 26 checks against the isolated production server, including the public/TCG pages, Contact/Quote email-only required attributes, security header, private/unknown 404s, robots/sitemap, method handling and invalid/cross-origin API requests. No external mail was sent.
