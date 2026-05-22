/**
 * CoinPay OAuth 2.0 client.
 * Handles token exchange, ID token verification, user info, and token revocation.
 */

import { importJWK, jwtVerify } from "jose";
import type { CoinPayTokenResponse, CoinPayUserInfo } from "@/types";
import { oauthConfig } from "./config";

// ─── Token Exchange ────────────────────────────────────────────────

/**
 * Exchange an authorization code for tokens (access, refresh, ID).
 */
export async function exchangeCodeForTokens(
  code: string,
  codeVerifier: string
): Promise<CoinPayTokenResponse> {
  const response = await fetch(oauthConfig.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: oauthConfig.clientId,
      client_secret: oauthConfig.clientSecret,
      redirect_uri: oauthConfig.redirectUri,
      code_verifier: codeVerifier,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Token exchange failed (${response.status}): ${errorBody}`);
  }

  return response.json() as Promise<CoinPayTokenResponse>;
}

// ─── JWKS Cache ────────────────────────────────────────────────────

let jwksCache: { keys: Record<string, unknown>[]; fetchedAt: number } | null = null;
const JWKS_CACHE_TTL = 60 * 60 * 1000; // 1 hour

async function getJWKS(): Promise<Record<string, unknown>[]> {
  if (jwksCache && Date.now() - jwksCache.fetchedAt < JWKS_CACHE_TTL) {
    return jwksCache.keys;
  }

  const response = await fetch(oauthConfig.jwksUri);
  if (!response.ok) {
    throw new Error(`Failed to fetch JWKS: ${response.status}`);
  }

  const jwks = await response.json();
  const keys = jwks.keys as Record<string, unknown>[];

  jwksCache = { keys, fetchedAt: Date.now() };
  return keys;
}

// ─── ID Token Verification ─────────────────────────────────────────

/**
 * Verify the ID token JWT against CoinPay's JWKS endpoint.
 * Validates signature, issuer, audience, and expiration.
 */
export async function verifyIdToken(idToken: string): Promise<CoinPayUserInfo> {
  const jwks = await getJWKS();

  const { payload } = await jwtVerify(idToken, async (protectedHeader) => {
    const kid = protectedHeader.kid;
    const matchingKey = jwks.find((k) => k.kid === kid);
    if (!matchingKey) {
      throw new Error(`No matching key found for kid: ${kid}`);
    }
    return await importJWK(matchingKey, protectedHeader.alg as string);
  }, {
    issuer: oauthConfig.issuer,
    audience: oauthConfig.clientId,
  });

  return {
    sub: (payload.sub as string) ?? "",
    email: (payload.email as string) ?? "",
    email_verified: (payload.email_verified as boolean) ?? false,
    name: (payload.name as string) ?? "",
    given_name: payload.given_name as string | undefined,
    family_name: payload.family_name as string | undefined,
    picture: payload.picture as string | undefined,
    coinpay_id: payload.coinpay_id as string | undefined,
    wallet_address: payload.wallet_address as string | undefined,
  };
}

// ─── User Info ─────────────────────────────────────────────────────

/**
 * Fetch user info from the CoinPay userinfo endpoint using an access token.
 */
export async function fetchUserInfo(accessToken: string): Promise<CoinPayUserInfo> {
  const response = await fetch(oauthConfig.userinfoEndpoint, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch user info (${response.status})`);
  }

  return response.json() as Promise<CoinPayUserInfo>;
}

// ─── Token Revocation ─────────────────────────────────────────────

/**
 * Revoke a refresh token on logout.
 */
export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  try {
    const response = await fetch(oauthConfig.revocationEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        token: refreshToken,
        client_id: oauthConfig.clientId,
        client_secret: oauthConfig.clientSecret,
        token_type_hint: "refresh_token",
      }),
    });

    if (!response.ok) {
      console.error(`Token revocation failed: ${response.status}`);
      // Non-fatal — we still clear the local session
    }
  } catch (error) {
    console.error("Token revocation error:", error);
    // Non-fatal — we still clear the local session
  }
}