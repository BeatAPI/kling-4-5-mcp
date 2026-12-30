<p align="center">
  <a href="https://beatapi.io/kling-4.5-api">
    <img src="assets/banner.svg" alt="Kling 4.5 MCP Server" width="100%" />
  </a>
</p>

# Kling 4.5 MCP Server for Claude, Cursor and Windsurf

[![CI](https://github.com/BeatAPI/kling-4-5-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/kling-4-5-mcp/actions/workflows/ci.yml)
[![MCP Compatible](https://img.shields.io/badge/MCP-1.0%20Compatible-22c55e?style=flat-square)](https://modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

Kling 4.5 is Kuaishou's video generation model for 4–45 second clips with synchronized stereo audio and first- and last-frame control.

The MCP server lets an agent create a 480p draft, check task status and request a 1080p final over stdio or Streamable HTTP.

[Kling 4.5 API](https://beatapi.io/kling-4.5-api) · [Kling 4.5 video examples and prompts](https://beatapi.io/kling-4-5-prompts) · [API pricing](https://beatapi.io/pricing) · [Kling 4.5 API reference](https://beatapi.io/docs/api-reference/video-api/kling-v4-5-preview)

[Hosted MCP endpoint](https://beatapi.io/mcp) · [Create an API key](https://beatapi.io/dashboard/apikeys)

## Architecture

```mermaid
flowchart LR
  A["Claude / Cursor / Windsurf / Cline"] --> B["BeatAPI Kling 4.5 MCP Server"]
  B -->|"Optional local frame"| C["POST /v1/files"]
  C -->|"Public HTTPS URL"| B
  B -->|"model=kling-v4.5-preview + Idempotency-Key"| D["POST /v1/videos/tasks"]
  D -->|"480p draft: true or 1080p final"| E["Poll GET /v1/tasks/{id}"]
  E -->|"kling45_finalize_draft"| F["Promote Draft → 1080p Final"]
  E -->|"succeeded"| G["MP4 Video URL + Usage Receipt"]
  E -->|"failed / moderated"| H["100% Automatic Refund"]
```

## Kling 4.5 pricing

Billed per output second. Synced stereo audio (`generate_audio`), aspect ratio, and frame inputs add **$0**. Failed or moderated jobs are **100% automatically refunded**. See [API pricing](https://beatapi.io/pricing).

| Model / Spec | Resolution | Per Second | 8s Clip | Notes |
| --- | --- | ---: | ---: | --- |
| `kling-v4.5-preview` (`kling-v4.5-preview-480p`) | `480p` (`draft: true`) | **$0.049** / s | **$0.392** | Fast Draft Mode; promote to 1080p within 7 days via `kling45_finalize_draft` |
| `kling-v4.5-preview` (`kling-v4.5-preview-1080p`) | `1080p` | **$0.1576** / s | **$1.2608** | 4–45s final render with synced stereo audio |
| `kling-v4-flash` (legacy) | `720p` | **$0.0799** / s | **$0.6392** | Legacy fast v4 tier |
| `kling-v4` (legacy) | `720p` / `1080p` | **$0.15** / **$0.23** / s | **$1.20** / **$1.84** | Legacy v4 tier |

## Available MCP Tools & Resources

| Tool | BeatAPI Endpoint | Description |
| --- | --- | --- |
| `kling45_text_to_video` | `POST /v1/videos/tasks` | Generate 4–45s 1080p video (or 480p `draft: true`) with synced stereo audio from text. |
| `kling45_image_to_video` | `POST /v1/videos/tasks` | Animate `first_frame_url` (and optional `last_frame_url`) into a 4–45s video. |
| `kling45_finalize_draft` | `POST /v1/videos/tasks` | Promote a succeeded 480p draft (`draft_task_id`, ≤7 days old) to its 1080p final. |
| `kling45_get_task` | `GET /v1/tasks/{task_id}` | Check status, usage receipt, and final MP4 URL (supports `wait_until_done: true`). |
| `kling45_upload_file` | `POST /v1/files` | Upload a local PNG/JPEG/WebP frame (stdio mode) and receive a public HTTPS URL. |
| `kling45_pricing_and_specs` | *(offline, zero-key)* | Inspect live `kling-v4.5-preview` contract, limits, Draft Mode rules, and verified rates. |
| `kling45_estimate_cost` | *(offline, zero-key)* | Estimate exact USD cost for 480p drafts, 1080p finals, or combined Draft → Final runs. |

- **MCP Resource:** `kling-4-5://specs` - machine-readable JSON contract, live model list, and pricing table.

## Quick Start

### 1. Claude Desktop / Cursor / Windsurf / Cline (`mcp.json`)

```json
{
  "mcpServers": {
    "kling-4-5": {
      "command": "npx",
      "args": ["-y", "github:BeatAPI/kling-4-5-mcp"],
      "env": {
        "BEATAPI_API_KEY": "sk-your-beatapi-key"
      }
    }
  }
}
```

### 2. Claude Code CLI

```bash
claude mcp add kling-4-5 -e BEATAPI_API_KEY=sk-your-beatapi-key -- npx -y github:BeatAPI/kling-4-5-mcp
```

### 3. Run Locally from Source (stdio & Streamable HTTP)

```bash
git clone https://github.com/BeatAPI/kling-4-5-mcp.git
cd kling-4-5-mcp
npm install && npm test
BEATAPI_API_KEY=sk-your-key npm start            # stdio transport (default)
npm run start:http                               # Streamable HTTP at http://localhost:8000/mcp
```

### 4. Docker (stdio & HTTP)

```bash
docker build -t beatapi-kling-4-5-mcp .

# Stdio mode (Claude Desktop / Glama inspection)
docker run --rm -i -e BEATAPI_API_KEY="$BEATAPI_API_KEY" beatapi-kling-4-5-mcp

# Streamable HTTP mode
docker run --rm -p 127.0.0.1:8000:8000 -e MCP_TRANSPORT=http beatapi-kling-4-5-mcp
```

## Example Agent Prompts

- *"Call `kling45_estimate_cost` for 3 draft takes and 1 final 1080p render of a 12-second clip."*
- *"Generate an 8-second 16:9 480p draft (`draft: true`) of a vintage red tram moving through neon rain with `kling45_text_to_video`."*
- *"Promote finished draft `task_7Qm2Xc9LpR4vT8sKa1Nf6YbH3eWdJ0uZ` to 1080p using `kling45_finalize_draft` (`wait_until_done: true`)."*
- *"Upload `./opening-frame.png` with `kling45_upload_file`, then animate it for 10 seconds at 1080p via `kling45_image_to_video`."*

## Configuration

| Environment Variable | Default | Purpose |
| --- | --- | --- |
| `BEATAPI_API_KEY` | *(required for generation)* | Bearer key from [API key dashboard](https://beatapi.io/dashboard/apikeys). `kling45_pricing_and_specs` and `kling45_estimate_cost` work offline without a key. |
| `BEATAPI_MODEL` | `kling-v4.5-preview` | Runtime model override (live options: `kling-v4.5-preview`, `kling-v4`, `kling-v4-flash`). |
| `BEATAPI_BASE_URL` | `https://api.beatapi.io` | BeatAPI gateway base URL. |
| `MCP_TRANSPORT` | `stdio` | Set to `http` (or pass `--http`) to serve Streamable HTTP MCP at `/mcp`. |
| `PORT` | `8000` | HTTP port when running in Streamable HTTP mode. |

## Testing

```bash
npm test
```

Runs strict TypeScript compilation (`tsc`) plus an end-to-end stdio JSON-RPC integration test covering `initialize`, `tools/list`, `kling45_pricing_and_specs`, and `kling45_estimate_cost`.

## License

MIT - see [LICENSE](LICENSE).

## Companion repositories

| Repository | Use case |
| --- | --- |
| [kling-4-5-api](https://github.com/BeatAPI/kling-4-5-api) | Python client and API examples |
| [kling-4-5-mcp](https://github.com/BeatAPI/kling-4-5-mcp) | MCP tools for AI assistants |
| [n8n-nodes-kling-4-5](https://github.com/BeatAPI/n8n-nodes-kling-4-5) | n8n workflow automation |
| [kling-4-5-comfyui](https://github.com/BeatAPI/kling-4-5-comfyui) | ComfyUI nodes and workflows |
| [awesome-kling-4-5-prompts](https://github.com/BeatAPI/awesome-kling-4-5-prompts) | Prompts and credited video examples |
