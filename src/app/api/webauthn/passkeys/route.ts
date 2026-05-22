/**
 * GET /api/webauthn/passkeys
 *
 * Lists all registered passkeys for the current user.
 */

import { NextResponse } from "next/server";
import { listPasskeys } from "@/lib/webauthn-server";
import { requireSession } from "@/lib/session";
import type { PasskeyInfo } from "@/types";

export async function GET() {
  try {
    const session = await requireSession();
    const credentials = listPasskeys(session.user.id);

    const passkeys: PasskeyInfo[] = credentials.map((cred) => ({
      id: cred.credentialID,
      name: cred.name,
      deviceType: cred.credentialDeviceType,
      createdAt: cred.createdAt,
      lastUsedAt: cred.counter, // approximate
      transports: cred.transports,
    }));

    return NextResponse.json({ passkeys });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[Passkeys List] Error:", message);
    return NextResponse.json(
      { error: "unauthorized", error_description: message },
      { status: 401 }
    );
  }
}