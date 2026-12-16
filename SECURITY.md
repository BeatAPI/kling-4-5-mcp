# Security Policy

## Protecting Your BeatAPI API Key

- Never hardcode `BEATAPI_API_KEY` inside source files, `mcp.json`, or container images.
- Pass `BEATAPI_API_KEY` through environment variables or the `Authorization: Bearer <key>` header in Streamable HTTP mode.
- Rotate compromised keys immediately at [beatapi.io/dashboard/apikeys](https://beatapi.io/dashboard/apikeys).

## Reporting a Vulnerability

If you discover a security vulnerability in **BeatAPI/kling-4-5-mcp**, please email **security@beatapi.io** with reproduction steps rather than opening a public issue. We acknowledge reports within 48 hours.
