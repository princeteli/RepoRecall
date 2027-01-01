const FOURTEEN_MINUTES_MS = 14 * 60 * 1000;

/**
 * Self-ping /health every 14 minutes in production to prevent Render free-tier spin-down.
 */
export const startKeepAlive = () => {
  const baseUrl = process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL;

  if (process.env.NODE_ENV !== "production" || !baseUrl) {
    return null;
  }

  const healthUrl = `${baseUrl.replace(/\/+$/, "")}/health`;
  console.log(`Keep-alive cron enabled: pinging ${healthUrl} every 14 minutes`);

  const timer = setInterval(async () => {
    try {
      const res = await fetch(healthUrl);
      if (!res.ok) {
        console.warn(`Keep-alive ping returned status ${res.status}`);
      }
    } catch (err) {
      console.warn("Keep-alive ping failed:", err.message);
    }
  }, FOURTEEN_MINUTES_MS);

  timer.unref?.();
  return timer;
};
