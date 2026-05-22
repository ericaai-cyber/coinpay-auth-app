/**
 * Core type definitions for CoinPay Auth application.
 * All shared interfaces and types live here.
 */

// ─── OAuth / CoinPay Types ────────────────────────────────────────

export interface CoinPayTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  id_token: string;
  scope: string;
}

export interface CoinPayUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  coinpay_id?: string;
  wallet_address?: string;
}

export interface OAuthState {
  state: string;
  code_verifier: string;
  code_challenge: string;
  redirect_url?: string;
  created_at: number;
}

// ─── Session Types ────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  picture?: string;
  coinpay_id?: string;
  wallet_address?: string;
  auth_method: "coinpay_oauth" | "webauthn";
  authenticated_at: number;
}

export interface SessionData {
  user: SessionUser;
  access_token?: string;
  refresh_token?: string;
  expires_at: number;
}

// ─── WebAuthn Types ───────────────────────────────────────────────

export interface StoredCredential {
  id: string;
  userId: string;
  credentialID: string; // base64url encoded
  credentialPublicKey: string; // base64url encoded
  counter: number;
  credentialDeviceType: string;
  credentialBackedUp: boolean;
  transports: string[];
  name: string;
  createdAt: number;
  aaguid: string;
}

export interface WebAuthnRegistrationRecord {
  userId: string;
  credential: StoredCredential;
}

export interface PasskeyInfo {
  id: string;
  name: string;
  deviceType: string;
  createdAt: number;
  lastUsedAt: number;
  transports: string[];
}

// ─── API Response Types ────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  error_description?: string;
}

export interface LoginBeginResponse {
  login_url: string;
  state: string;
}

export interface CallbackResponse {
  user: SessionUser;
  redirect_url: string;
}

export interface RegistrationBeginResponse {
  userId: string;
  options: unknown; // PublicKeyCredentialCreationOptionsJSON
}

export interface RegistrationFinishResponse {
  credentialId: string;
  name: string;
}

export interface AuthenticationBeginResponse {
  options: unknown; // PublicKeyCredentialRequestOptionsJSON
}

export interface AuthenticationFinishResponse {
  user: SessionUser;
}