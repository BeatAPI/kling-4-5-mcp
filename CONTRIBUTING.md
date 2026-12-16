# Contributing to BeatAPI/kling-4-5-mcp

Thank you for helping improve **BeatAPI/kling-4-5-mcp**!

## Development Guidelines

1. **Follow the live BeatAPI OpenAPI contract:** all generation calls target `https://api.beatapi.io/v1/videos/tasks` with `Authorization: Bearer <BEATAPI_API_KEY>` and `Idempotency-Key`. See [Kling 4.5 Preview API Reference](https://docs.beatapi.io/api-reference/video-api/kling-v4-5-preview).
2. **Preserve zero-key discovery:** the MCP server must boot cleanly without `BEATAPI_API_KEY` so `initialize`, `tools/list`, `kling45_pricing_and_specs`, and `kling45_estimate_cost` always work offline.
3. **Never commit secrets or real API keys:** pass `BEATAPI_API_KEY` via environment variables.
4. **Run `npm test` before opening a PR.**

## Reporting Issues

Open an issue at [github.com/BeatAPI/kling-4-5-mcp/issues](https://github.com/BeatAPI/kling-4-5-mcp/issues) with your Node.js version, MCP client name, and redacted error response.
