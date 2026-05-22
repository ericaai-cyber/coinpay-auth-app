/**
 * Challenge store for OAuth state and WebAuthn challenges.
 * These are temporary values that need to persist across requests.
 *
 * Production note: Replace with Redis or database for multi-instance
 * deployments. The TTL-based cleanup works for single-instance dev.
 */

import type { OAuthState } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────

interface ChallengeEntry<T> {
  value: T;
  expiresAt: number;
}

// ─── In-Memory Store ──────────────────────────────────────────────

const oauthStates = new Map<string, ChallengeEntry<OAuthState>>();
const webauthnChallenges = new Map<string, ChallengeEntry<string>>();

const TTL_MS = 10 * 60 * 1000; // 10 minutes

// Periodic cleanup every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of oauthStates) {
    if (now > entry.expiresAt) oauthStates.delete(key);
  }
  for (const [key, entry] of webauthnChallenges) {
    if (now > entry.expiresAt) webauthnChallenges.delete(key);
  }
}, 5 * 60 * 1000);

// ─── OAuth State ───────────────────────────────────────────────────

/**
 * Store an OAuth state bundle keyed by its state parameter.
 */
export function storeOAuthState(stateBundle: OAuthState): void {
  oauthStates.set(stateBundle.state, {
    value: stateBundle,
    expiresAt: Date.now() + TTL_MS,
  });
}

/**
 * Retrieve and consume an OAuth state bundle.
 * Returns undefined if not found or expired.
 */
export function consumeOAuthState(state: string): OAuthState | undefined {
  const entry = oauthStates.get(state);
  if (!entry) return undefined;
  oauthStates.delete(state); // consume (one-time use)
  if (Date.now() > entry.expiresAt) return undefined;
  return entry.value;
}

// ─── WebAuthn Challenges ──────────────────────────────────────────

/**
 * Store a WebAuthn challenge keyed by a session or user identifier.
 */
export function storeWebAuthnChallenge(key: string, challenge: string): void {
  webauthnChallenges.set(key, {
    value: challenge,
    expiresAt: Date.now() + TTL_MS,
  });
}

/**
 * Retrieve and consume a WebAuthn challenge.
 */
export function consumeWebAuthnChallenge(key: string): string | undefined {
  const entry = webauthnChallenges.get(key);
  if (!entry) return undefined;
  webauthnChallenges.delete(key); // consume (one-time use)
  if (Date.now() > entry.expiresAt) return undefined;
  return entry.value;
}