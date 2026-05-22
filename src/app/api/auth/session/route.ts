/**
 * GET /api/auth/session
 *
 * Returns the current session data for client-side use.
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ session: null });
    }

    // Strip sensitive fields before sending to client
    return NextResponse.json({
      session: {
        user: session.user,
        expires_at: session.expires_at,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[Session] Error:", message);
    return NextResponse.json({ session: null }, { status: 500 });
  }
}