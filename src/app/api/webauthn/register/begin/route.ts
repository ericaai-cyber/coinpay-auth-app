/**
 * POST /api/webauthn/register/begin
 *
 * Starts the WebAuthn registration flow.
 * Generates registration options and stores the challenge.
 */

import { NextRequest, NextResponse } from "next/server";
import { beginRegistration, storeWebAuthnChallenge } from "@/lib";
import { getSession } from "@/lib/session";
import { v4 as uuidv4 } from "uuid";

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    // Allow both authenticated users (adding a passkey) and new users (first registration)
    let userId: string;
    let userName: string;
    let userDisplayName: string;

    if (session?.user) {
      userId = session.user.id;
      userName = session.user.email;
      userDisplayName = session.user.name;
    } else {
      // New user — assign a temporary ID
      const body = await request.json().catch(() => ({}));
      userId = body.userId || uuidv4();
      userName = body.email || `user_${userId.slice(0, 8)}@coinpay.auth`;
      userDisplayName = body.name || "New User";
    }

    const { options, challenge } = await beginRegistration(userId, userName, userDisplayName);

    // Store challenge keyed by userId for verification
    storeWebAuthnChallenge(userId, challenge);

    // Also store a mapping from challenge -> userId for the finish endpoint
    storeWebAuthnChallenge(`challenge_${challenge}`, userId);

    return NextResponse.json({
      userId,
      options,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to begin registration";
    console.error("[WebAuthn Register Begin] Error:", message);
    return NextResponse.json({ error: "registration_begin_failed", error_description: message }, { status: 500 });
  }
}