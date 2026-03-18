import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { exec } from "child_process";

const DEPLOY_SECRET = process.env.DEPLOY_WEBHOOK_SECRET || "";

function verifySignature(payload: string, signature: string): boolean {
  if (!DEPLOY_SECRET) return false;
  const expected =
    "sha256=" +
    crypto.createHmac("sha256", DEPLOY_SECRET).update(payload).digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}

export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-hub-signature-256") || "";
  const event = request.headers.get("x-github-event") || "";
  const body = await request.text();

  // Validate webhook signature
  if (!verifySignature(body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // Only deploy on push to main
  if (event === "push") {
    const payload = JSON.parse(body);
    if (payload.ref !== "refs/heads/main") {
      return NextResponse.json({ skipped: true, reason: "Not main branch" });
    }
  } else if (event === "ping") {
    return NextResponse.json({ pong: true });
  } else {
    return NextResponse.json({ skipped: true, reason: `Ignored event: ${event}` });
  }

  // Trigger deploy in background (detached so it survives app restart)
  exec(
    "/var/www/inspire/deploy.sh >> /var/www/inspire/deploy.log 2>&1",
    { detached: true, cwd: "/var/www/inspire" } as Parameters<typeof exec>[1],
  );

  return NextResponse.json({ deploying: true, timestamp: new Date().toISOString() });
}
