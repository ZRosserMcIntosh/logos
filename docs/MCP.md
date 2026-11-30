# Shared MCP integration

Node 22.13+, npm install. Set LOGOS_DB to the same absolute private SQLite path for the local UI, Claude stdio and remote service on the same host. Use one trusted OS account; this prototype has no project isolation. Do not put unpublished narrative content into Git.

Claude Desktop:
```json
{"mcpServers":{"logos":{"command":"node","args":["/absolute/path/logos/src/mcp.js"],"env":{"LOGOS_DB":"/absolute/private/path/story.sqlite"}}}}
```
Claude Code: configure an equivalent stdio command with the same environment and path. MCP clients can search, read history, draft, and propose references; approval is available only in the local author UI.

## Remote Streamable HTTP (experimental, not deployed)
Run npm run remote with LOGOS_DB, LOGOS_ISSUER, LOGOS_JWKS_URL, LOGOS_RESOURCE (HTTPS origin + /mcp), LOGOS_ALLOWED_SUBJECTS (comma-separated exact OAuth subject IDs). A trusted HTTPS reverse proxy must route /mcp and /.well-known/oauth-protected-resource to port 8788 on loopback. Configure an external OAuth authorization server supporting PKCE S256 and client registration or predefined clients as required by each host. It must issue signed access tokens with audience LOGOS_RESOURCE, issuer LOGOS_ISSUER, expiration, subject and scope string containing logos.read and optionally logos.propose. Use RS256 or ES256. Verify that these are access tokens, not ID tokens, in provider configuration. Only explicitly allowed subject IDs can access this single universe. No anonymous narrative access. The proxy must implement rate limits and request logging without recording tokens or narrative bodies. Do not publish the author UI.

ChatGPT: configure a custom remote MCP app in an eligible workspace using the HTTPS /mcp URL and OAuth client configuration. Claude: configure a remote MCP connector with the same URL and appropriate OAuth client. Exact setup depends on the chosen provider and host. No live provider or client connection has been verified yet.

References: https://developers.openai.com/plugins/build/auth and https://ts.sdk.modelcontextprotocol.io/server . Both clients must use the same authorized store. Read-only scope cannot invoke proposal tools. Human approval remains local.

Remaining: provider interoperability tests, OAuth negative-path and HTTP protocol tests, tenant isolation, production DB migrations, full audit attribution and rate limiting.
