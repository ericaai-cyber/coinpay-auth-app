/**
 * JWT-based session management using jose for signing/verification.
 * Sessions are stored in HTTP-only cookies.
 */

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionData, SessionUser } from "@/types";
import { sessionConfig, appConfig } from "./config";

// ─── Key Derivation ────────────────────────────────────────────────

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(sessionConfig.secret);
}

// ─── Create Session ────────────────────────────────────────────────

/**
 * Create a signed JWT session and set it as an HTTP-only cookie.
 * Returns the session data.
 */
export async function createSession(user: SessionUser, accessToken?: string, refreshToken?: string): Promise<SessionData> {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionConfig.maxAgeSeconds;

  const sessionData: SessionData = {
    user,
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_at: expiresAt,
  };

  const token = await new SignJWT({ ...sessionData })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .setIssuer(appConfig.url)
    .setSubject(user.id)
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(sessionConfig.cookieName, token, sessionConfig.cookieOptions);

  return sessionData;
}

// ─── Get Session ───────────────────────────────────────────────────

/**
 * Verify and return the current session from cookies.
 * Returns null if no valid session exists.
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionConfig.cookieName)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      issuer: appConfig.url,
    });

    const session = payload as unknown as SessionData;

    // Check expiration
    if (session.expires_at && session.expires_at < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

// ─── Require Session ───────────────────────────────────────────────

/**
 * Get the current session or throw an error if not authenticated.
 */
export async function requireSession(): Promise<SessionData> {
  const session = await getSession();
  if (!session) {
    throw new Error("Authentication required");
  }
  return session;
}

// ─── Destroy Session ───────────────────────────────────────────────

/**
 * Clear the session cookie.
 */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(sessionConfig.cookieName, "", {
    ...sessionConfig.cookieOptions,
    maxAge: 0,
  });
}

// ─── Check Authentication (client-side helper) ────────────────────

/**
 * Client-side check: call /api/auth/session to get current session.
 */
export async function getClientSession(): Promise<SessionData | null> {
  try {
    const response = await fetch(`${appConfig.url}/api/auth/session`, {
      credentials: "include",
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.session as SessionData | null;
  } catch {
    return null;
  }
}