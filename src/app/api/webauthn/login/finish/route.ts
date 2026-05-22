/**
 * POST /api/webauthn/login/finish
 *
 * Completes the WebAuthn authentication flow.
 * Verifies the credential response and creates a session.
 */

import { NextRequest, NextResponse } from "next/server";
import { finishAuthentication, consumeWebAuthnChallenge } from "@/lib";
import { createSession } from "@/lib/session";
import { getCredentialById } from "@/lib/credential-store";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { credential } = body as { credential: AuthenticationResponseJSON };

    if (!credential) {
      return NextResponse.json(
        { error: "missing_params", error_description: "Missing credential" },
        { status: 400 }
      );
    }

    // Find the credential by its ID to look up the user
    const storedCred = getCredentialById(credential.id);
    if (!storedCred) {
      return NextResponse.json(
        { error: "credential_not_found", error_description: "No matching credential found" },
        { status: 400 }
      );
    }

    // Look up the challenge by the user ID
    const challengeKey = `login_${storedCred.userId}`;
    let challenge = consumeWebAuthnChallenge(challengeKey);

    // Fallback: try the anonymous key
    if (!challenge) {
      const anonymousChallenge = consumeWebAuthnChallenge("login_anonymous");
      if (anonymousChallenge) {
        challenge = anonymousChallenge;
      } else {
        return NextResponse.json(
          { error: "invalid_challenge", error_description: "Challenge not found or expired" },
          { status: 400 }
        );
      }
    }

    // Consume the challenge mapping
    consumeWebAuthnChallenge(`challenge_${challenge}`);

    // Verify the authentication response
    const result = await finishAuthentication(challenge, credential);

    // Create session
    await createSession({
      id: result.userId,
      email: `user_${result.userId.slice(0, 8)}@coinpay.auth`,
      name: "Passkey User",
      auth_method: "webauthn",
      authenticated_at: Date.now(),
    });

    return NextResponse.json({
      user: {
        id: result.userId,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to finish authentication";
    console.error("[WebAuthn Login Finish] Error:", message);
    return NextResponse.json(
      { error: "authentication_finish_failed", error_description: message },
      { status: 500 }
    );
  }
}