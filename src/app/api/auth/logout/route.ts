/**
 * POST /api/auth/logout
 *
 * Revokes the refresh token with CoinPay and destroys the local session.
 */

import { NextResponse } from "next/server";
import { getSession, destroySession, revokeRefreshToken } from "@/lib";

export async function POST() {
  try {
    // Get current session to revoke the refresh token
    const session = await getSession();

    if (session?.refresh_token) {
      // Attempt to revoke the refresh token at CoinPay
      await revokeRefreshToken(session.refresh_token);
    }

    // Destroy the local session cookie
    await destroySession();

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[Logout] Error:", message);

    // Even if revocation fails, destroy local session
    await destroySession();

    return NextResponse.json({ success: true });
  }
}