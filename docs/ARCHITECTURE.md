# LOGOS architecture

A reusable narrative authoring system, not a chatbot. Target: 63,779 distinct, intentional, reviewed intra-story references per flagship universe. Never manufacture edges to reach the number.

## Modules
Scriptorium: scene and dialogue editor; Canon: approved facts; Genesis: history; Chronos: event time versus reveal order; Nexus: typed graph; Persona: character knowledge, beliefs and lies; Oracle: setups/payoffs; Apocrypha: intentionally unresolved mysteries; Atlas: geographic tile IDs; Harmonia: musical motifs; Concordance: lexical and semantic search; Inquisition: continuity and quality audits.

## Production architecture
Next.js/TypeScript, PostgreSQL with indexed tenant-scoped graph edges, optional pgvector/PostGIS, durable jobs, Tiptap, WebGL graph visualization. Store immutable revisions with optimistic concurrency; branch, diff, review and merge narrative changes. Record story time, presentation order, branch predicates, localization, evidence anchors and provenance separately. Keep objective truth distinct from character belief and player discovery. Never reveal restricted author information through player-facing exports.

MCP: one shared domain service, local stdio for Claude Code/Desktop and authenticated remote Streamable HTTP for supported ChatGPT and Claude clients. Remote deployment must enforce OAuth, audience/issuer validation, tenant isolation, role scopes, rate limits, audit logs and explicit human approval for canon promotion. Do not expose an unauthenticated write endpoint. Provider-independent agents use the same tools. No model receives unrestricted database credentials.

## Review
A reference counts only if both endpoints exist and the connection adds meaning. Require source/target evidence, explanation, distinct semantic relationship, author review and valid revisions. Track stale references, unresolved setups, contradictions, duplicate edges, branch reachability and spoiler leakage. Separate human-reviewed quality from model scores.

## Roadmap
1. Local persistent graph and MCP tools (this foundation).
2. Postgres migrations, tenant authorization, revisions and approval workflow.
3. Scriptorium, timeline, character knowledge and arc visualization.
4. Agent proposals, semantic retrieval, continuity checks and budgeted simulations.
5. Authenticated remote MCP, client interoperability and versioned game exports.
6. Benchmark 63,779 edges with synthetic fixtures, never count fixtures as real references.

Private story data must stay outside this public MIT repository. Use fictional neutral fixtures only.
