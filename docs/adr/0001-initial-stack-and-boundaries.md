# ADR-0001: Initial Stack and Trust Boundaries

- Status: Accepted for the initial implementation; deployment topology superseded by [ADR-0002](0002-dual-site-deployment.md)

> The single-Vercel/single-domain portion of this ADR is superseded by ADR-0002. The application, snapshot, security and MCP decisions remain in force.
- Date: 2026-12-08
- Deciders: Wiki maintainers
- Related: cflmy/wiki#1 (Epic), M0/M1/M3

## Context

The Wiki must be a public, searchable, traceable knowledge portal that humans and agents can consume without giving the runtime Git credentials, write access, a database, a separate search service, or a custom MCP transport. The repository started empty.

The initial release therefore needs one Next.js application, one Fumadocs source, one Vercel project, one public domain, and one read-only remote MCP endpoint. External knowledge stays authoritative in its owning repositories and is projected at fixed commits.

## Decision

1. **Framework and versions.** Use the official Fumadocs Next.js template shape with `fumadocs-core@16.20.0`, `fumadocs-mdx@16.0.0`, `fumadocs-ui` installed as `@fumadocs/base-ui@16.20.0`, Next.js `16.5.1`, React `19.3.1`, Tailwind CSS `4.3.5`, TypeScript `7.0.2`, and pnpm `12.26.0` with a single lockfile. Pin the MCP side to `@modelcontextprotocol/server@2.4.0`, `mcp-handler@2.5.0`, and Zod `4.6.7`, because mcp-handler 2.x requires the MCP SDK v2 packages and Zod 4.
2. **One source, two collections.** `content/local` holds reviewed Wiki-owned pages; `content/imported` holds generated projections. Both are compiled by the same Fumadocs source; `doc_id` is the stable identity and is independent of Git paths.
3. **Fixed external commits.** `sources.json` declares approved repositories, candidate refs, include/exclude globs, mount points, `doc_ids`, and statuses. Each sync resolves the ref to an exact commit; `data/snapshot/sources.lock.json` records the published identity and CI re-imports from that lock. Runtime never resolves a branch or contacts GitHub.
4. **Deterministic snapshot.** `scripts/build-snapshot.ts` builds a sorted manifest over local and imported docs, hashes the content, records raw SHA-256 and fixed-commit URLs, and derives `snapshot_id` from a canonical JSON projection. Deployment timestamps are excluded from identity.
5. **Sanitized Markdown, not executable MDX.** Fumadocs consumes MDX, so external Markdown is parsed with `remark-parse`/`remark-gfm` and serialized after AST-level removal or escaping of MDX ESM, JSX, expressions, raw HTML, remote images, and dangerous protocols. Code fences are preserved verbatim. The generated page is a trusted representation, not a renamed copy of arbitrary `.md`/`.mdx`.
6. **Search.** The web route and MCP use one `createFromSource(source)` instance. Project and status are encoded as search tags; the custom `buildIndex` only adds tags and reuses Fumadocs structured data.
7. **MCP.** `mcp-handler` supplies the standard stateless Streamable HTTP transport; the official SDK supplies negotiation and error envelopes. We evaluated `registerSearchTool` and `registerSourceTools`, but did not use them directly because the required contract needs project/status filters, stable `doc_id` input, bounded results, `get_source`, and explicit completeness flags, which those tools do not expose. The implementation is a thin tool layer over the same Fumadocs source, LLMS renderer, and search server; it does not duplicate the index, protocol, or transport. This exception and its upgrade condition are recorded here.
8. **Deployment (initial topology, superseded by ADR-0002).** The first implementation used one Vercel Next.js project and one public domain. ADR-0002 replaces this with two independent Vercel/EdgeOne deployments sharing one snapshot; the remaining constraints (no global `output: 'export'`, no database, no Redis, no separate MCP repository, preview `noindex`, native-platform WAF) remain in force.
9. **Raw files.** Original bytes are stored under `data/raw` and served only through a manifest mapping with a SHA-256 check and `text/plain; charset=utf-8`, `nosniff`, and `noindex`.

## Consequences

- The repository can build and serve a real Marqdo vertical slice without runtime GitHub access.
- External content must be re-synced when the approved commit changes; generating a new snapshot is an explicit reviewed step.
- The thin MCP adapter is a maintained surface. If Fumadocs later exposes project/status/doc_id/source filters and bounded output through official tools, the adapter should be removed in favor of the official registration.
- `snapshot_id` changes when generated pages or local source hashes change, even if the visible text is unchanged. That is intentional: it identifies the published artifact.
- The initial deployment, custom domain, WAF, and real preview/production readback remain blocked until the repository owner supplies Vercel/DNS authorization. They are not claimed as complete.
- Search relevance is measured only by spot checks in this initialization; a top-5 baseline with a real query set remains unverified.
