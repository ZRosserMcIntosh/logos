# MCP clients
Local stdio prototype: install Node 22+, npm install, npm test. Set LOGOS_DB to an absolute private database path outside the checkout. Claude Desktop configuration example:
```json
{"mcpServers":{"logos":{"command":"node","args":["/absolute/path/logos/src/mcp.js"],"env":{"LOGOS_DB":"/absolute/private/path/story.sqlite"}}}}
```
Claude Code can register the equivalent stdio command using its MCP configuration. Restart the client and verify tool discovery. No API key required for this local server.

ChatGPT requires a supported remote MCP integration for this design. The local stdio process is NOT a ChatGPT connector. Implement authenticated Streamable HTTP with the official SDK and current client requirements; verify against official documentation before release. Both clients must ultimately point at the same authorized backend. Do not tunnel this prototype directly to the internet.

Tools: search_nodes, get_node, create_draft, propose_reference, get_connections, narrative_stats. No canon approval tool yet. All content is draft-only. Local database assumes one trusted author context; no multiuser authorization yet.
