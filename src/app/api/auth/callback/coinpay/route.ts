/**
 * GET /api/auth/callback/coinpay
 *
 * CoinPay OAuth 2.0 callback handler.
 * Verifies state, exchanges code for tokens, verifies ID token, creates session.
 */

import { NextRequest, NextResponse } from "next/server";
import { consumeOAuthState, exchangeCodeForTokens, verifyIdToken, createSession } from "@/lib";
import { appConfig } from "@/lib/config";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  // Check for OAuth error response
  if (error) {
    console.error("[Callback] OAuth error:", error, errorDescription);
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error)}&error_description=${encodeURIComponent(errorDescription ?? "")}`, appConfig.url)
    );
  }

  // Validate required parameters
  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/login?error=missing_params&error_description=Missing+code+or+state", appConfig.url)
    );
  }

  // Verify state parameter (CSRF protection)
  const stateBundle = consumeOAuthState(state);
  if (!stateBundle) {
    console.error("[Callback] Invalid or expired state parameter");
    return NextResponse.redirect(
      new URL("/login?error=invalid_state&error_description=State+parameter+invalid+or+expired", appConfig.url)
    );
  }

  try {
    // Exchange authorization code for tokens
    const tokenResponse = await exchangeCodeForTokens(code, stateBundle.code_verifier);

    // Verify the ID token
    const userInfo = await verifyIdToken(tokenResponse.id_token);

    // Create session
    await createSession(
      {
        id: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
        coinpay_id: userInfo.coinpay_id,
        wallet_address: userInfo.wallet_address,
        auth_method: "coinpay_oauth",
        authenticated_at: Date.now(),
      },
      tokenResponse.access_token,
      tokenResponse.refresh_token
    );

    // Redirect to the originally requested URL or dashboard
    const redirectUrl = stateBundle.redirect_url || "/dashboard";
    return NextResponse.redirect(new URL(redirectUrl, appConfig.url));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[Callback] Error during token exchange/verification:", message);
    return NextResponse.redirect(
      new URL(`/login?error=auth_failed&error_description=${encodeURIComponent(message)}`, appConfig.url)
    );
  }
}