/**
 * Client-side WebAuthn helpers using @simplewebauthn/browser v13.
 */

import {
  startRegistration,
  startAuthentication,
} from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

/**
 * Start a WebAuthn registration flow.
 * 1. Call /api/webauthn/register/begin to get options
 * 2. Use browser API to create credential
 * 3. Call /api/webauthn/register/finish to complete
 */
export async function registerPasskey(name?: string): Promise<{ credentialId: string; name: string }> {
  // Step 1: Get registration options from server
  const beginRes = await fetch("/api/webauthn/register/begin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
    credentials: "include",
  });

  if (!beginRes.ok) {
    const error = await beginRes.json();
    throw new Error(error.error_description || "Failed to begin registration");
  }

  const { userId, options } = await beginRes.json();

  // Step 2: Browser creates credential
  let credential;
  try {
    credential = await startRegistration({
      optionsJSON: options as PublicKeyCredentialCreationOptionsJSON,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "InvalidStateError") {
      throw new Error("This passkey already exists. Try a different authenticator.");
    }
    throw err;
  }

  // Step 3: Send credential to server for verification
  const finishRes = await fetch("/api/webauthn/register/finish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, credential, name }),
    credentials: "include",
  });

  if (!finishRes.ok) {
    const error = await finishRes.json();
    throw new Error(error.error_description || "Failed to finish registration");
  }

  return finishRes.json();
}

/**
 * Start a WebAuthn authentication flow.
 * 1. Call /api/webauthn/login/begin to get options
 * 2. Use browser API to get credential
 * 3. Call /api/webauthn/login/finish to verify
 */
export async function authenticateWithPasskey(): Promise<{ user: { id: string } }> {
  // Step 1: Get authentication options from server
  const beginRes = await fetch("/api/webauthn/login/begin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    credentials: "include",
  });

  if (!beginRes.ok) {
    const error = await beginRes.json();
    throw new Error(error.error_description || "Failed to begin authentication");
  }

  const { options } = await beginRes.json();

  // Step 2: Browser authenticates
  let credential;
  try {
    credential = await startAuthentication({
      optionsJSON: options as PublicKeyCredentialRequestOptionsJSON,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "NotAllowedError") {
      throw new Error("Authentication was cancelled or timed out.");
    }
    throw err;
  }

  // Step 3: Send credential to server for verification
  const finishRes = await fetch("/api/webauthn/login/finish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ credential }),
    credentials: "include",
  });

  if (!finishRes.ok) {
    const error = await finishRes.json();
    throw new Error(error.error_description || "Failed to finish authentication");
  }

  return finishRes.json();
}

/**
 * Check if WebAuthn is supported in the current browser.
 */
export function isWebAuthNSupported(): boolean {
  return typeof window !== "undefined" && !!window.PublicKeyCredential;
}