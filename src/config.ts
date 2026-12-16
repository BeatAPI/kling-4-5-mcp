export const SERVER_NAME = 'beatapi-kling-4-5-mcp';
export const SERVER_VERSION = '2.0.0';
export const DEFAULT_BASE_URL = 'https://api.beatapi.io';
export const DEFAULT_MODEL = 'kling-v4.5-preview';
export const MODEL_ENDPOINT = '/v1/videos/tasks';
export const LIVE_PAGE_URL = 'https://beatapi.io/kling-4.5-api';
export const API_DOCS_URL = 'https://docs.beatapi.io/api-reference/video-api/kling-v4-5-preview';

export const MODEL_SPECS = {
  displayName: 'Kling 4.5 Preview',
  status: 'live',
  releasedAt: '2026-12-14',
  maker: 'Kuaishou (Kling AI)',
  defaultModel: 'kling-v4.5-preview',
  supportedLiveModels: ['kling-v4.5-preview', 'kling-v4', 'kling-v4-flash'],
  endpoint: 'POST /v1/videos/tasks',
  pollEndpoint: 'GET /v1/tasks/{task_id}',
  uploadEndpoint: 'POST /v1/files',
  resolutions: ['480p', '1080p'],
  aspectRatios: ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9'],
  duration: {
    min: 4,
    max: 45,
    default: 5,
  },
  maxFrames: 2,
  draftWorkflow: {
    draftResolution: '480p',
    finalResolution: '1080p',
    promotionWindowDays: 7,
    maxPromotionsPerDraft: 1,
    notes: 'Pass draft=true for 480p trial ($0.049/sec), then pass only model + draft_task_id (and optional resolution="1080p") to render the 1080p final ($0.1576/sec).',
  },
  audio: {
    field: 'generate_audio',
    default: true,
    extraCost: 0,
  },
  pricingSummary:
    'Live Kling 4.5 Preview on BeatAPI: 480p Draft $0.049/s ($0.392/8s) · 1080p Final $0.1576/s ($1.2608/8s). Audio included; failed tasks 100% refunded.',
  pricingTable: [
    {
      specId: 'kling-v4.5-preview-480p',
      model: 'kling-v4.5-preview',
      tier: '480p Draft (draft: true)',
      ratePerSecondUsd: 0.049,
      clip8sUsd: 0.392,
      note: 'Fast Draft Mode; promote to 1080p within 7 days via draft_task_id',
    },
    {
      specId: 'kling-v4.5-preview-1080p',
      model: 'kling-v4.5-preview',
      tier: '1080p Final',
      ratePerSecondUsd: 0.1576,
      clip8sUsd: 1.2608,
      note: '4–45s 1080p video with synced stereo audio included',
    },
    {
      specId: 'kling-v4-flash-720p',
      model: 'kling-v4-flash',
      tier: '720p (legacy v4 Flash)',
      ratePerSecondUsd: 0.0799,
      clip8sUsd: 0.6392,
      note: 'Legacy fast v4 tier',
    },
    {
      specId: 'kling-v4-720p',
      model: 'kling-v4',
      tier: '720p (legacy v4)',
      ratePerSecondUsd: 0.15,
      clip8sUsd: 1.2,
      note: 'Legacy v4 tier',
    },
    {
      specId: 'kling-v4-1080p',
      model: 'kling-v4',
      tier: '1080p (legacy v4)',
      ratePerSecondUsd: 0.23,
      clip8sUsd: 1.84,
      note: 'Legacy v4 1080p tier',
    },
  ],
  livePageUrl: LIVE_PAGE_URL,
  apiDocsUrl: API_DOCS_URL,
  blogUrl: 'https://beatapi.io/blog/what-is-kling-4-5-preview',
  pricingUrl: 'https://beatapi.io/pricing',
  apiKeysUrl: 'https://beatapi.io/dashboard/apikeys',
} as const;

export function resolveBaseUrl(override?: string): string {
  return (override ?? process.env.BEATAPI_BASE_URL ?? DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
}

export function resolveApiKey(override?: string): string | undefined {
  const val = (override ?? process.env.BEATAPI_API_KEY ?? '').trim();
  return val.length > 0 ? val : undefined;
}

export function resolveModel(explicit?: string): string {
  const val = (explicit ?? process.env.BEATAPI_MODEL ?? DEFAULT_MODEL).trim();
  return val.length > 0 ? val : DEFAULT_MODEL;
}
