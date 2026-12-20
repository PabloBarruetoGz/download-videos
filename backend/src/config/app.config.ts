export const appConfig = () => ({
  app: {
    port: Number(process.env.PORT ?? 3001),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    version: process.env.DV_VERSION ?? 'development',
  },
  downloader: {
    binaryPath: process.env.YT_DLP_BINARY_PATH ?? 'yt-dlp',
    storagePath: process.env.DV_STORAGE_PATH ?? '/tmp/download-videos',
    minFreeBytes: Number(process.env.DV_MIN_FREE_BYTES ?? 1610612736),
    maxBytes: Number(process.env.DV_MAX_BYTES ?? 1073741824),
    maxConcurrent: Number(process.env.DV_MAX_CONCURRENT ?? 2),
    timeoutMs: Number(process.env.DV_TIMEOUT_MS ?? 600000),
  },
});
