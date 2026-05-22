/**
 * POST /api/webauthn/register/finish
 *
 * Completes the WebAuthn registration flow.
 * Verifies the credential response and stores the new passkey.
 */

import { NextRequest, NextResponse } from "next/server";
import { finishRegistration, consumeWebAuthnChallenge } from "@/lib";
import { createSession } from "@/lib/session";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, credential, name } = body as {
      userId: string;
      credential: RegistrationResponseJSON;
      name?: string;
    };

    if (!userId || !credential) {
      return NextResponse.json(
        { error: "missing_params", error_description: "Missing userId or credential" },
        { status: 400 }
      );
    }

    // Retrieve and consume the stored challenge
    const challenge = consumeWebAuthnChallenge(userId);
    if (!challenge) {
      return NextResponse.json(
        { error: "invalid_challenge", error_description: "Challenge not found or expired" },
        { status: 400 }
      );
    }

    // Also consume the challenge->userId mapping
    consumeWebAuthnChallenge(`challenge_${challenge}`);

    // Verify and store the credential
    const storedCredential = await finishRegistration(
      userId,
      challenge,
      credential,
      name || "New Passkey"
    );

    // Create a session for the newly registered user
    await createSession({
      id: userId,
      email: `user_${userId.slice(0, 8)}@coinpay.auth`,
      name: name || "New User",
      auth_method: "webauthn",
      authenticated_at: Date.now(),
    });

    return NextResponse.json({
      credentialId: storedCredential.credentialID,
      name: storedCredential.name,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to finish registration";
    console.error("[WebAuthn Register Finish] Error:", message);
    return NextResponse.json(
      { error: "registration_finish_failed", error_description: message },
      { status: 500 }
    );
  }
}