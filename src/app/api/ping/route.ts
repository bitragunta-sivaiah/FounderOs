import { NextResponse } from "next/server";

// Deliberately unauthenticated and side-effect free — used only to confirm
// the server is actually reachable, distinct from the browser's navigator.onLine.
export async function HEAD() {
  return new NextResponse(null, { status: 200 });
}

export async function GET() {
  return NextResponse.json({ success: true, data: { ok: true, ts: Date.now() } });
}
