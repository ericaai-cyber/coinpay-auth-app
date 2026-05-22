/**
 * Central barrel export for all library modules.
 */

export { oauthConfig, coinpayApiConfig, webauthnConfig, sessionConfig, appConfig } from "./config";
export { generateCodeVerifier, generateCodeChallenge, generateState, createOAuthState, buildAuthorizationUrl } from "./pkce";
export { exchangeCodeForTokens, verifyIdToken, fetchUserInfo, revokeRefreshToken } from "./oauth-client";
export { createSession, getSession, requireSession, destroySession, getClientSession } from "./session";
export { beginRegistration, finishRegistration, beginAuthentication, finishAuthentication, listPasskeys, removePasskey } from "./webauthn-server";
export { storeCredential, getCredentialsForUser, getCredentialById, updateCredentialCounter, deleteCredential } from "./credential-store";
export { storeOAuthState, consumeOAuthState, storeWebAuthnChallenge, consumeWebAuthnChallenge } from "./challenge-store";