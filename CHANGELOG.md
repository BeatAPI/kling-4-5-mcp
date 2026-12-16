# Changelog

All notable changes to **BeatAPI/kling-4-5-mcp** are documented in this file.

## [2.0.0] - 2026-12-16

### Changed
- Upgraded package, MCP server name (`beatapi-kling-4-5-mcp`), and default model to live **Kling 4.5 Preview** (`kling-v4.5-preview`).
- Upgraded MCP tools to live Kling 4.5 Preview tools: `kling45_text_to_video`, `kling45_image_to_video`, `kling45_finalize_draft`, `kling45_get_task`, `kling45_upload_file`, `kling45_pricing_and_specs`, and `kling45_estimate_cost`.
- Added full support for **4–45s duration**, **6 aspect ratios** (`16:9`, `9:16`, `1:1`, `4:3`, `3:4`, `21:9`), **first & last frames**, **synced stereo audio (`generate_audio`)**, and **480p Draft Mode → 1080p Final promotion (`draft_task_id`)**.
- Updated verified live BeatAPI pricing (`$0.049/sec` 480p draft / `$0.392` per 8s; `$0.1576/sec` 1080p final / `$1.2608` per 8s) and MCP resource URI (`kling-4-5://specs`).

## [1.0.0] - 2026-12-08

### Added
- Initial MCP server supporting stdio and Streamable HTTP transports with Docker and CI verification.
