/**
 * Credential store for WebAuthn credentials.
 *
 * Production note: This uses in-memory storage. For production,
 * replace these functions with database calls (PostgreSQL, Redis, etc.)
 * by implementing the same interface. The API is intentionally simple
 * to make this swap straightforward.
 */

import type { StoredCredential } from "@/types";

// ─── In-Memory Store ──────────────────────────────────────────────

const credentials = new Map<string, StoredCredential>();

// ─── Store Operations ──────────────────────────────────────────────

/**
 * Store a new credential.
 */
export function storeCredential(credential: StoredCredential): void {
  credentials.set(credential.credentialID, credential);
}

/**
 * Get all credentials for a user.
 */
export function getCredentialsForUser(userId: string): StoredCredential[] {
  const result: StoredCredential[] = [];
  for (const cred of credentials.values()) {
    if (cred.userId === userId) {
      result.push(cred);
    }
  }
  return result;
}

/**
 * Get a specific credential by its credential ID.
 */
export function getCredentialById(credentialId: string): StoredCredential | undefined {
  return credentials.get(credentialId);
}

/**
 * Update the sign counter for a credential.
 */
export function updateCredentialCounter(credentialId: string, newCounter: number): void {
  const cred = credentials.get(credentialId);
  if (cred) {
    cred.counter = newCounter;
    credentials.set(credentialId, cred);
  }
}

/**
 * Delete a credential by its credential ID.
 */
export function deleteCredential(credentialId: string): boolean {
  return credentials.delete(credentialId);
}