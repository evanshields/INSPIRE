const OPENCLAW_GATEWAY_URL =
  process.env.OPENCLAW_GATEWAY_URL || "http://localhost:18789";

export async function getGatewayHealth(): Promise<{
  healthy: boolean;
  url: string;
  details?: any;
}> {
  try {
    const res = await fetch(`${OPENCLAW_GATEWAY_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      return { healthy: true, url: OPENCLAW_GATEWAY_URL, details: data };
    }
    return { healthy: false, url: OPENCLAW_GATEWAY_URL };
  } catch {
    return { healthy: false, url: OPENCLAW_GATEWAY_URL };
  }
}

export async function getAgentStatus(): Promise<any[]> {
  try {
    const res = await fetch(`${OPENCLAW_GATEWAY_URL}/api/agents`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data) ? data : data.agents || [];
    }
    return [];
  } catch {
    return [];
  }
}
