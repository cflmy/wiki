# ADR-0002: Dual-Site Deployment with One Knowledge Snapshot

- Status: Accepted for the dual-site implementation
- Date: 2026-12-08
- Deciders: Wiki maintainers
- Related: cflmy/wiki#2, cflmy/wiki#1, ADR-0001

## Context

The original Wiki design had one Vercel project and one public domain. Domestic reachability and single-platform reliability require a second complete public entrance. The requirement is explicit: `wiki.cflmy.com` on Vercel and `wiki.cflmy.cn` on EdgeOne Makers, both using native CDNs, with no third-party CDN in front of Vercel and no reverse proxy of `.cn` to `.com`.

The two sites must not become two products. They share the application, knowledge projection, source commits, snapshot identity, search semantics and MCP tool contract. Only deployment and representation differences are allowed.

## Decision

1. **One source tree, one app core.** The same `app/`, `lib/source.ts`, `lib/search.ts` and `lib/mcp.ts` serve both platforms. No `wiki-vercel/`, `wiki-edgeone/` or second MCP implementation.
2. **Site-aware representation, domain-independent knowledge.** `lib/site.ts` resolves the current deployment origin from controlled build-time configuration (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_KIND`). It never derives the origin from an arbitrary request Host. `canonical_url` is fixed to `https://wiki.cflmy.com`; site-local links, sitemap, robots and LLMS use the current site origin.
3. **Stable snapshot identity.** `buildSnapshot()` hashes knowledge content, stable source commits, statuses, limits and generation rules. Site origin, deployment ID, generated time and platform region are excluded. `verify-snapshot` explicitly re-generates with a domestic origin and asserts the same `snapshot_id`.
4. **Canonical strategy.** `.com` HTML self-canonicalizes. `.cn` equivalent HTML uses the corresponding `.com` canonical URL. Production LLMS indexes, aggregates, and the discovery manifest are indexable. Public Markdown advertises the corresponding HTML canonical. Preview, raw downloads, and MCP responses retain `X-Robots-Tag: noindex`.
5. **Explicit site switch.** A client component preserves the current path, query and hash when switching between `.com` and `.cn`. No IP/language/UA redirect. Preview deployments have no public switch and are `noindex`.
6. **Independent deployment.** `.com` uses Vercel native CDN/functions; `.cn` uses EdgeOne Makers native CDN/functions. Each has its own production trigger, Preview, readback and rollback. The shared GitHub Actions quality gate is called by both deployment jobs; one platform failure does not cancel the other.
7. **EdgeOne adaptation.** EdgeOne does not support Next.js built-in rewrites, so `edgeone.json` mirrors the public `.md` and project `.txt` rewrites. Next middleware remains for Accept-based Markdown negotiation where supported. This is a deployment adapter, not a second routing contract.
8. **No cross-site runtime dependency.** Neither site fetches the other at runtime. A site outage does not break the other's HTML, Markdown, raw, search or MCP. The site switch is a normal link only.
9. **Honest synchronization state.** Each target is verified independently. A B/A deployment split is `lagging`, not "fully synchronized". No fragments from different snapshots are combined as one normative answer.
10. **Credentials split.** `VERCEL_TOKEN` exists only in the `production-vercel` environment; `EDGEONE_TOKEN` only in `production-edgeone`. Neither is available to the public runtime.

## Consequences

- The application must remain platform-neutral: Web-standard Request/Response, Node runtime where required, no Vercel-only public protocol.
- `mcp-handler` remains the shared StreamHandler until real EdgeOne testing proves a necessary minimal adapter. EdgeOne Route Handler/function behavior is not claimed verified yet.
- `snapshot_id` can remain unchanged across site origins and deployments, while application commits may differ; release evidence must record both.
- `.cn` canonical references to `.com` are only correct for equivalent published pages. If `.com` lags and lacks a page, the operator sets `NEXT_PUBLIC_CANONICAL_SELF=true` for that `.cn` deployment and verifies with `--self-canonical`, then returns to `.com` canonical after alignment. The default is the `.com` canonical because both sites derive from the same snapshot and CI is expected to verify both.
- The actual Vercel/EdgeOne projects, DNS, `.cn` filing/region, native WAF and real mainland readback remain `BLOCKED` until the owner supplies access. Local dual builds and the 136-check verifier are not production acceptance.
- EdgeOne rewrites, function limits, SSE behavior and cold/warm latency require D0/D4 verification on the real platform.
