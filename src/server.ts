import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { BeatApiClient, BeatApiError, type BeatApiTask, extractOutputUrl } from './client.js';
import { API_DOCS_URL, DEFAULT_MODEL, LIVE_PAGE_URL, MODEL_SPECS, SERVER_NAME, SERVER_VERSION, resolveModel } from './config.js';

const httpsUrl = z.string().url().startsWith('https://');
const ratioEnum = z.enum(['16:9', '9:16', '1:1', '4:3', '3:4', '21:9']).default('16:9');
const resolutionEnum = z.enum(['480p', '1080p', '720p']).optional();
const draftTaskIdSchema = z
  .string()
  .regex(/^task_[0-9A-Za-z]{32}$/, 'draft_task_id must be "task_" followed by 32 letters or digits');

function okJson(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function errJson(err: unknown) {
  if (err instanceof BeatApiError) {
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              error: err.message,
              status_code: err.statusCode,
              error_code: err.errorCode,
              docs: API_DOCS_URL,
              model_page: LIVE_PAGE_URL,
            },
            null,
            2,
          ),
        },
      ],
    };
  }
  return {
    isError: true,
    content: [{ type: 'text' as const, text: JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2) }],
  };
}

function summarize(task: BeatApiTask) {
  return {
    task_id: task.id,
    status: task.status,
    stage: task.stage,
    model: task.model,
    video_url: extractOutputUrl(task),
    poll_after_seconds: task.poll_after_seconds ?? 8,
    usage: task.usage,
    error: task.error ?? (task.error_message ? { code: task.error_code, message: task.error_message } : null),
  };
}

function resolveKling45Resolution(model: string, draft: boolean, resolution?: string): string {
  if (model !== DEFAULT_MODEL) {
    return resolution ?? '720p';
  }
  if (draft) {
    if (resolution && resolution !== '480p') {
      throw new BeatApiError('A Kling 4.5 Preview draft is 480p only; omit resolution or send "480p".', 400, 'bad_request');
    }
    return '480p';
  }
  if (resolution === '480p') {
    throw new BeatApiError(
      'Kling 4.5 Preview renders 1080p; 480p is only for Draft Mode (set draft: true).',
      400,
      'bad_request',
    );
  }
  if (resolution && resolution !== '1080p') {
    throw new BeatApiError('Kling 4.5 Preview supports only "480p" (with draft: true) or "1080p".', 400, 'bad_request');
  }
  return '1080p';
}

async function submit(client: BeatApiClient, payload: Record<string, unknown>, wait: boolean, timeout: number) {
  const created = await client.createTask(payload);
  if (!wait) {
    return okJson({
      ...summarize(created),
      next_step: `Call kling45_get_task with task_id="${created.id}".`,
    });
  }
  return okJson(summarize(await client.pollUntilDone(created.id, timeout)));
}

export function createMcpServer(options?: { apiKey?: string; baseUrl?: string; localUploads?: boolean }): McpServer {
  const client = new BeatApiClient(options);
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.resource('kling-4-5-specs', 'kling-4-5://specs', async (uri) => ({
    contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(MODEL_SPECS, null, 2) }],
  }));

  const common = {
    model: z
      .string()
      .optional()
      .describe('BeatAPI model ID (defaults to kling-v4.5-preview; legacy options: kling-v4, kling-v4-flash).'),
    duration: z.number().int().min(4).max(45).default(5).describe('Video duration in whole seconds (4–45s; default 5).'),
    aspect_ratio: ratioEnum.describe('Output aspect ratio: 16:9, 9:16, 1:1, 4:3, 3:4, or 21:9.'),
    draft: z
      .boolean()
      .default(false)
      .describe('Set true to generate a cheaper 480p draft ($0.049/sec) promotable to 1080p within 7 days.'),
    resolution: resolutionEnum.describe('Output resolution: 1080p for final video, or 480p when draft=true.'),
    generate_audio: z
      .boolean()
      .default(true)
      .describe('Generate synced stereo soundtrack (true by default; does not change price).'),
    callback_url: httpsUrl.optional().describe('Optional public HTTPS URL for signed webhook notifications.'),
    wait_until_done: z.boolean().default(false).describe('Poll until the task succeeds or fails before returning.'),
    timeout_seconds: z.number().int().min(15).max(1800).default(900).describe('Max wait time when wait_until_done=true.'),
  };

  server.tool(
    'kling45_text_to_video',
    'Generate a 4–45s Kling 4.5 Preview video with synced stereo audio from text via BeatAPI (1080p final or 480p Draft Mode).',
    { prompt: z.string().min(1).max(5000).describe('Scene, camera movement, lighting, and sound prompt (1–5000 chars).'), ...common },
    async (args) => {
      try {
        const model = resolveModel(args.model);
        const resolution = resolveKling45Resolution(model, args.draft, args.resolution);
        const payload: Record<string, unknown> = {
          model,
          prompt: args.prompt,
          duration: args.duration,
          aspect_ratio: args.aspect_ratio,
          resolution,
          ...(model === DEFAULT_MODEL ? { generate_audio: args.generate_audio } : {}),
          ...(model === DEFAULT_MODEL && args.draft ? { draft: true } : {}),
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'kling45_image_to_video',
    'Animate a first frame (and optional last frame) into a 4–45s Kling 4.5 Preview video via BeatAPI (1080p final or 480p Draft Mode).',
    {
      prompt: z.string().min(1).max(5000).describe('Motion, camera, and audio direction between frames (1–5000 chars).'),
      first_frame_url: httpsUrl.describe('Public HTTPS URL of the first frame (upload local files via kling45_upload_file).'),
      last_frame_url: httpsUrl.optional().describe('Optional public HTTPS URL of the closing frame.'),
      ...common,
    },
    async (args) => {
      try {
        const model = resolveModel(args.model);
        const resolution = resolveKling45Resolution(model, args.draft, args.resolution);
        const images = args.last_frame_url ? [args.first_frame_url, args.last_frame_url] : [args.first_frame_url];
        const payload: Record<string, unknown> = {
          model,
          prompt: args.prompt,
          images,
          duration: args.duration,
          resolution,
          ...(model === DEFAULT_MODEL ? { aspect_ratio: args.aspect_ratio, generate_audio: args.generate_audio } : {}),
          ...(model === DEFAULT_MODEL && args.draft ? { draft: true } : {}),
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'kling45_finalize_draft',
    'Promote a succeeded Kling 4.5 Preview 480p draft (within 7 days) into its 1080p final video ($0.1576/sec) via draft_task_id.',
    {
      draft_task_id: draftTaskIdSchema.describe('Finished 480p draft task ID (task_ followed by 32 alphanumeric chars).'),
      callback_url: httpsUrl.optional().describe('Optional public HTTPS URL for signed webhook notifications.'),
      wait_until_done: z.boolean().default(false).describe('Poll until the 1080p final succeeds or fails.'),
      timeout_seconds: z.number().int().min(15).max(1800).default(900),
    },
    async (args) => {
      try {
        const payload: Record<string, unknown> = {
          model: DEFAULT_MODEL,
          draft_task_id: args.draft_task_id,
          resolution: '1080p',
          ...(args.callback_url ? { callback_url: args.callback_url } : {}),
        };
        return await submit(client, payload, args.wait_until_done, args.timeout_seconds);
      } catch (e) {
        return errJson(e);
      }
    },
  );

  server.tool(
    'kling45_get_task',
    'Check BeatAPI task status and retrieve the final MP4 URL and usage receipt by task_id (optional wait_until_done polling).',
    {
      task_id: z.string().min(1).describe('BeatAPI task ID returned when the task was created.'),
      wait_until_done: z.boolean().default(false),
      timeout_seconds: z.number().int().min(15).max(1800).default(900),
    },
    async (args) => {
      try {
        const task = args.wait_until_done
          ? await client.pollUntilDone(args.task_id, args.timeout_seconds)
          : await client.getTask(args.task_id);
        return okJson(summarize(task));
      } catch (e) {
        return errJson(e);
      }
    },
  );

  if (options?.localUploads !== false) {
    server.tool(
      'kling45_upload_file',
      'Upload a local PNG/JPEG/WebP frame (or media file) to BeatAPI POST /v1/files and receive a public HTTPS URL.',
      { file_path: z.string().min(1).describe('Absolute or relative path to the local image or media file.') },
      async (args) => {
        try {
          return okJson(await client.uploadFile(args.file_path));
        } catch (e) {
          return errJson(e);
        }
      },
    );
  }

  server.tool(
    'kling45_pricing_and_specs',
    'Inspect live BeatAPI Kling 4.5 Preview (kling-v4.5-preview) parameters, Draft Mode rules, and verified per-second USD pricing. Works without an API key.',
    {},
    async () => okJson(MODEL_SPECS),
  );

  server.tool(
    'kling45_estimate_cost',
    'Estimate exact USD cost for Kling 4.5 Preview (480p Draft, 1080p Final, or Draft + Final workflow) offline with no API key.',
    {
      duration: z.number().int().min(4).max(45).default(8).describe('Clip duration in seconds (4–45; default 8).'),
      draft_takes: z.number().int().min(0).max(50).default(1).describe('Number of 480p draft takes ($0.049/sec each).'),
      final_renders: z.number().int().min(0).max(50).default(1).describe('Number of 1080p final renders ($0.1576/sec each).'),
    },
    async (args) => {
      const draftUsd = Number((args.duration * 0.049 * args.draft_takes).toFixed(4));
      const finalUsd = Number((args.duration * 0.1576 * args.final_renders).toFixed(4));
      return okJson({
        model: DEFAULT_MODEL,
        duration_seconds: args.duration,
        draft_takes: args.draft_takes,
        final_renders: args.final_renders,
        rates_usd_per_second: { draft_480p: 0.049, final_1080p: 0.1576 },
        breakdown_usd: { draft_480p: draftUsd, final_1080p: finalUsd },
        total_usd: Number((draftUsd + finalUsd).toFixed(4)),
        audio_extra_cost_usd: 0,
        pricing_url: MODEL_SPECS.pricingUrl,
      });
    },
  );

  return server;
}
