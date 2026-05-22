/**
 * PKCE (Proof Key for Code Exchange) utility for OAuth 2.0.
 * Generates code verifier, challenge, and state parameters.
 */

import { randomBytes, createHash } from "crypto";
import type { OAuthState } from "@/types";

/**
 * Generate a cryptographically random string for use as code_verifier.
 * Must be between 43 and 128 characters per RFC 7636.
 */
export function generateCodeVerifier(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Generate the code_challenge from a code_verifier using S256 method.
 * code_challenge = BASE64URL(SHA256(code_verifier))
 */
export function generateCodeChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/**
 * Generate a random state parameter for CSRF protection.
 */
export function generateState(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Create a full OAuth state bundle with PKCE parameters.
 */
export function createOAuthState(redirectUrl?: string): OAuthState {
  const state = generateState();
  const code_verifier = generateCodeVerifier();
  const code_challenge = generateCodeChallenge(code_verifier);

  return {
    state,
    code_verifier,
    code_challenge,
    redirect_url: redirectUrl,
    created_at: Date.now(),
  };
}

/**
 * Build the full CoinPay authorization URL with PKCE parameters.
 */
export function buildAuthorizationUrl(stateBundle: OAuthState): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.COINPAY_OAUTH_CLIENT_ID ?? "",
    redirect_uri: process.env.COINPAY_OAUTH_REDIRECT_URI ?? "",
    scope: "openid profile email",
    state: stateBundle.state,
    code_challenge: stateBundle.code_challenge,
    code_challenge_method: "S256",
  });

  const issuer = process.env.COINPAY_OAUTH_ISSUER ?? "https://auth.coinpay.com";
  return `${issuer}/authorize?${params.toString()}`;
}