/**
 * DELETE /api/webauthn/passkeys/[id]
 *
 * Deletes a specific passkey for the current user.
 */

import { NextRequest, NextResponse } from "next/server";
import { removePasskey } from "@/lib/webauthn-server";
import { requireSession } from "@/lib/session";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "missing_id", error_description: "Passkey ID is required" },
        { status: 400 }
      );
    }

    const deleted = removePasskey(decodeURIComponent(id));

    if (!deleted) {
      return NextResponse.json(
        { error: "not_found", error_description: "Passkey not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[Passkey Delete] Error:", message);
    return NextResponse.json(
      { error: "delete_failed", error_description: message },
      { status: 500 }
    );
  }
}