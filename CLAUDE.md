# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Multilingual Customer Support MCP App — an MCP Server with interactive UI views (MCP Apps / SEP-1865) for a global CS team. It renders sandboxed iframe-based dashboards inside MCP Hosts (Claude Desktop, VS Code, basic-host). Vonage CPaaS (SMS, WhatsApp, Voice) is real API integration; translation uses real OpenAI gpt-4o-mini API; ticket system, CRM, and Slack are mocks.

The implementation spec is in `multilingual-cs-mcp-app-spec.md` (Japanese). Always refer to it for detailed requirements.

## Tech Stack

- **Runtime**: Node.js 18+, TypeScript (strict mode), ESM (`"type": "module"`)
- **Server**: MCP SDK (`@modelcontextprotocol/sdk`) + MCP Apps extension (`@modelcontextprotocol/ext-apps`)
- **Views**: Vite + `vite-plugin-singlefile` (each view bundled to a single self-contained HTML)
- **External API**: Vonage (`@vonage/server-sdk`, `@vonage/messages`, `@vonage/voice`)
- **Dev tools**: `tsx` (TypeScript execution), `concurrently` (parallel processes)

## Build & Run Commands

```bash
# Install dependencies
npm install

# Build everything (type-check + server declarations + view bundles)
npm run build

# Build views only (each HTML individually via Vite)
npm run build:views

# Development mode (watch views + auto-restart server)
npm start

# Run as stdio transport (for Claude Desktop / VS Code)
node dist/main.js --stdio

# Run as HTTP transport (for basic-host testing, default port 3001)
node dist/main.js
```

Note: The `build:views` script uses a shell `for` loop. On Windows, use a Node script or individual builds per view.

## Architecture

```
MCP Host (Claude Desktop / VS Code)
  └── Sandboxed iframe (MCP App View) ←── postMessage (JSON-RPC)
        ↕
MCP Server (Node.js, stdio or HTTP)
  ├── Tools (6): view_ticket, draft_reply, triage_dashboard,
  │               send_customer_notify, escalate_call, analytics_overview
  ├── Vonage API wrappers (src/vonage/) — real SMS/WhatsApp/Voice
  ├── Services (src/services/) ────── OpenAI translation
  └── Mock layer (src/mocks/) ─────── tickets, customers, slack
```

### Key Pattern: Tool + UI Resource Pairing

Every tool must register **both** a UI Resource and a Tool:

1. `registerAppResource(server, uri, uri, { mimeType: RESOURCE_MIME_TYPE }, htmlLoader)` — serves the bundled HTML
2. `registerAppTool(server, name, { ..., _meta: { ui: { resourceUri, visibility: ["model", "app"] } } }, handler)` — links tool to UI

Tool handlers return both `content` (text fallback) and `structuredContent` (data for the UI).

### View (iframe) Pattern

Views use `@modelcontextprotocol/ext-apps` client:
- `app.ontoolresult` receives `structuredContent` for rendering
- `app.callServerTool()` triggers server tools from UI buttons
- `app.sendMessage()` sends messages to the chat
- `app.onthemechange` handles light/dark theme
- **`app.connect()` must be called last**, after all handlers are set

## Directory Structure (Target)

```
server.ts          — MCP Server: registers all tools + UI resources
main.ts            — Entry point: stdio vs HTTP transport switching
src/tools/         — Tool handlers (one per tool)
src/vonage/        — Vonage API wrappers (client.ts, sms.ts, whatsapp.ts, voice.ts)
src/services/      — Real external API integrations (translator using OpenAI)
src/mocks/         — Mock data/services (tickets, customers, slack)
src/types/         — Shared TypeScript types
views/             — MCP App Views (HTML + TS per view, shared/ for common CSS/theme)
dist/              — Build output (single-file HTMLs from Vite)
```

## Vonage Integration

- `VONAGE_MOCK=true` env var switches to mock mode (no API key required)
- Phone numbers use international format without `+` prefix (e.g., `"819012345678"`)
- WhatsApp uses Sandbox number `14157386102` for testing
- Voice API requires Application ID + Private Key (not just API Key/Secret)
- Credentials go in `.env` (never commit); private key at `./private.key`

## TypeScript Configuration

Two tsconfig files:
- `tsconfig.json` — Frontend type-checking (includes DOM lib, `noEmit: true`)
- `tsconfig.server.json` — Server build (`NodeNext` module resolution, declaration output)

## Vite Configuration

- Uses `INPUT` env var to specify which view HTML to build
- `vite-plugin-singlefile` inlines all CSS/JS into a single HTML file
- `emptyOutDir: false` to preserve other built views
