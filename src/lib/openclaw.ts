const OPENCLAW_WEB_URL =
  process.env.OPENCLAW_WEB_URL || "http://127.0.0.1:46180";
const OPENCLAW_GATEWAY_URL =
  process.env.OPENCLAW_GATEWAY_URL || "http://127.0.0.1:3000";

export async function getGatewayHealth(): Promise<{
  healthy: boolean;
  url: string;
  details?: any;
}> {
  try {
    // OpenClaw web UI is on port 46180 (HTTP). Port 3000 is the internal
    // gateway which uses a non-HTTP protocol and resets plain HTTP connections.
    const res = await fetch(OPENCLAW_WEB_URL, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok || res.status === 302 || res.status === 401) {
      // Any response means OpenClaw is running (may redirect to login)
      return { healthy: true, url: OPENCLAW_WEB_URL };
    }
    return { healthy: false, url: OPENCLAW_WEB_URL };
  } catch {
    return { healthy: false, url: OPENCLAW_WEB_URL };
  }
}

export async function getAgentStatus(): Promise<any[]> {
  // OpenClaw doesn't expose a public agent listing API.
  // Return empty for now — can be wired up when OpenClaw adds one.
  return [];
}
