import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { getGatewayHealth, getAgentStatus } from "@/lib/openclaw";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [gateway, agents] = await Promise.all([
    getGatewayHealth(),
    getAgentStatus(),
  ]);

  return NextResponse.json({ gateway, agents });
}
