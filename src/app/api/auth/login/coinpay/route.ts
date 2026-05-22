/**
 * POST /api/auth/login/coinpay
 *
 * Initiates the CoinPay OAuth 2.0 login flow with PKCE.
 * Generates state and PKCE parameters, stores them, and redirects to CoinPay.
 */

import { NextRequest, NextResponse } from "next/server";
import { createOAuthState, buildAuthorizationUrl, storeOAuthState } from "@/lib";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const redirectUrl = body.redirect_url as string | undefined;

    // Generate OAuth state bundle with PKCE
    const stateBundle = createOAuthState(redirectUrl);

    // Store state for verification on callback
    storeOAuthState(stateBundle);

    // Build the authorization URL
    const authUrl = buildAuthorizationUrl(stateBundle);

    return NextResponse.json({
      login_url: authUrl,
      state: stateBundle.state,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to initiate login";
    console.error("[Login] Error:", message);
    return NextResponse.json({ error: "login_failed", error_description: message }, { status: 500 });
  }
}