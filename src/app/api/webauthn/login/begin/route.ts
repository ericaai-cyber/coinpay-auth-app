/**
 * POST /api/webauthn/login/begin
 *
 * Starts the WebAuthn authentication flow.
 * Generates authentication options and stores the challenge.
 */

import { NextRequest, NextResponse } from "next/server";
import { beginAuthentication, storeWebAuthnChallenge } from "@/lib";
import { getSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    const body = await request.json().catch(() => ({}));

    // If user is logged in, scope challenge to their credentials
    // Otherwise, allow any credential (discoverable/passkey)
    const userId = session?.user?.id || body.userId;

    const { options, challenge } = await beginAuthentication(userId);

    // Store challenge keyed by a unique identifier
    // Use "login" as prefix since we don't yet know which credential will be used
    const challengeKey = userId ? `login_${userId}` : `login_anonymous`;
    storeWebAuthnChallenge(challengeKey, challenge);

    // Also store by challenge value so finish can look it up
    storeWebAuthnChallenge(`challenge_${challenge}`, userId || "anonymous");

    return NextResponse.json({ options });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to begin authentication";
    console.error("[WebAuthn Login Begin] Error:", message);
    return NextResponse.json(
      { error: "authentication_begin_failed", error_description: message },
      { status: 500 }
    );
  }
}