export const appConfig = () => ({
  app: {
    port: Number(process.env.PORT ?? 3001),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  },
  downloader: {
    binaryPath: process.env.YT_DLP_BINARY_PATH ?? './bin/yt-dlp',
    downloadUrl:
      process.env.YT_DLP_DOWNLOAD_URL ??
      'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos',
  },
});
