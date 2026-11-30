# LOGOS

Open-source narrative engineering for fictional universes. MIT licensed.

## Quick start
Node 22.13+:
```sh
npm install
npm test
export LOGOS_DB="$HOME/logos-story.sqlite"
npm run ui
```
Open http://127.0.0.1:8787. Create drafts, connect them, review proposals, revise entries, and inspect the live arc diagram. Start Claude's stdio MCP using the same database (see docs/MCP.md). The author UI is loopback-only and assumes a trusted local OS user. Do not proxy it to the internet.

Remote MCP: see docs/MCP.md for the external OAuth prerequisites. This is an early single-universe prototype, not a production multi-tenant service. Graph view is capped and ordered by insertion, not chronology. No invented progress. No real story content is bundled.

See [architecture](docs/ARCHITECTURE.md) for the long-term vision.
