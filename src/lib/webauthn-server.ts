/**
 * WebAuthn server-side utilities using @simplewebauthn/server v13.
 * Handles registration and authentication challenge generation/verification.
 */

import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import type { StoredCredential } from "@/types";
import { webauthnConfig } from "./config";
import { getCredentialsForUser, storeCredential, getCredentialById, updateCredentialCounter, deleteCredential } from "./credential-store";

// ─── Helper: string to Uint8Array ─────────────────────────────────

function stringToUint8Array(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

// ─── Registration ──────────────────────────────────────────────────

/**
 * Generate registration options for a new passkey.
 */
export async function beginRegistration(
  userId: string,
  userName: string,
  userDisplayName: string
): Promise<{ options: PublicKeyCredentialCreationOptionsJSON; challenge: string }> {
  const existingCredentials = getCredentialsForUser(userId);

  const options = await generateRegistrationOptions({
    rpID: webauthnConfig.rpId,
    rpName: webauthnConfig.rpName,
    userID: stringToUint8Array(userId) as Uint8Array<ArrayBuffer>,
    userName,
    userDisplayName,
    attestationType: "none",
    excludeCredentials: existingCredentials.map((cred) => ({
      id: cred.credentialID,
      transports: cred.transports as import("@simplewebauthn/server").AuthenticatorTransportFuture[],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
  });

  return { options, challenge: options.challenge };
}

/**
 * Verify registration response and store the new credential.
 */
export async function finishRegistration(
  userId: string,
  challenge: string,
  credential: RegistrationResponseJSON,
  credentialName: string
): Promise<StoredCredential> {
  const verification = await verifyRegistrationResponse({
    response: credential,
    expectedChallenge: challenge,
    expectedOrigin: webauthnConfig.rpOrigin,
    expectedRPID: webauthnConfig.rpId,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("Registration verification failed");
  }

  const { registrationInfo } = verification;

  const stored: StoredCredential = {
    id: registrationInfo.credential.id,
    userId,
    credentialID: registrationInfo.credential.id,
    credentialPublicKey: Buffer.from(registrationInfo.credential.publicKey).toString("base64url"),
    counter: registrationInfo.credential.counter,
    credentialDeviceType: registrationInfo.credentialDeviceType,
    credentialBackedUp: registrationInfo.credentialBackedUp,
    transports: credential.response.transports ?? [],
    name: credentialName || "Passkey",
    createdAt: Date.now(),
    aaguid: registrationInfo.aaguid,
  };

  storeCredential(stored);

  return stored;
}

// ─── Authentication ─────────────────────────────────────────────────

/**
 * Generate authentication options for an existing passkey.
 */
export async function beginAuthentication(
  userId?: string
): Promise<{ options: PublicKeyCredentialRequestOptionsJSON; challenge: string }> {
  let allowCredentials: {
    id: string;
    transports?: import("@simplewebauthn/server").AuthenticatorTransportFuture[];
  }[] = [];

  if (userId) {
    const existingCredentials = getCredentialsForUser(userId);
    allowCredentials = existingCredentials.map((cred) => ({
      id: cred.credentialID,
      transports: cred.transports as import("@simplewebauthn/server").AuthenticatorTransportFuture[],
    }));
  }

  const options = await generateAuthenticationOptions({
    rpID: webauthnConfig.rpId,
    userVerification: "preferred",
    allowCredentials,
  });

  return { options, challenge: options.challenge };
}

/**
 * Verify authentication response and return the credential's user ID.
 */
export async function finishAuthentication(
  challenge: string,
  credential: AuthenticationResponseJSON
): Promise<{ userId: string; credentialId: string }> {
  // Find the credential by its ID
  const storedCred = getCredentialById(credential.id);
  if (!storedCred) {
    throw new Error("Credential not found");
  }

  const verification = await verifyAuthenticationResponse({
    response: credential,
    expectedChallenge: challenge,
    expectedOrigin: webauthnConfig.rpOrigin,
    expectedRPID: webauthnConfig.rpId,
    credential: {
      id: storedCred.credentialID,
      publicKey: Buffer.from(storedCred.credentialPublicKey, "base64url"),
      counter: storedCred.counter,
      transports: storedCred.transports as import("@simplewebauthn/server").AuthenticatorTransportFuture[],
    },
  });

  if (!verification.verified) {
    throw new Error("Authentication verification failed");
  }

  // Update the counter
  updateCredentialCounter(storedCred.credentialID, verification.authenticationInfo.newCounter);

  return {
    userId: storedCred.userId,
    credentialId: storedCred.credentialID,
  };
}

// ─── Passkey Management ────────────────────────────────────────────

/**
 * Get all passkeys for a user.
 */
export function listPasskeys(userId: string): StoredCredential[] {
  return getCredentialsForUser(userId);
}

/**
 * Delete a passkey by credential ID.
 */
export function removePasskey(credentialId: string): boolean {
  return deleteCredential(credentialId);
}