/**
 * Environment variable configuration with validation.
 * All env access is centralized here — no raw process.env elsewhere.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, value: string | undefined, fallback: string): string {
  return value ?? fallback;
}

// ─── OAuth Config ──────────────────────────────────────────────────

export const oauthConfig = {
  get clientId() {
    return required("COINPAY_OAUTH_CLIENT_ID", process.env.COINPAY_OAUTH_CLIENT_ID);
  },
  get clientSecret() {
    return required("COINPAY_OAUTH_CLIENT_SECRET", process.env.COINPAY_OAUTH_CLIENT_SECRET);
  },
  get redirectUri() {
    return required("COINPAY_OAUTH_REDIRECT_URI", process.env.COINPAY_OAUTH_REDIRECT_URI);
  },
  get issuer() {
    return optional("COINPAY_OAUTH_ISSUER", process.env.COINPAY_OAUTH_ISSUER, "https://auth.coinpay.com");
  },
  get authorizationEndpoint() {
    return `${this.issuer}/authorize`;
  },
  get tokenEndpoint() {
    return `${this.issuer}/token`;
  },
  get userinfoEndpoint() {
    return `${this.issuer}/userinfo`;
  },
  get jwksUri() {
    return `${this.issuer}/.well-known/jwks.json`;
  },
  get logoutEndpoint() {
    return `${this.issuer}/logout`;
  },
  get revocationEndpoint() {
    return `${this.issuer}/revoke`;
  },
  scopes: ["openid", "profile", "email"],
} as const;

// ─── CoinPay API Config ───────────────────────────────────────────

export const coinpayApiConfig = {
  get apiKey() {
    return optional("COINPAY_API_KEY", process.env.COINPAY_API_KEY, "");
  },
  get apiUrl() {
    return optional("COINPAY_API_URL", process.env.COINPAY_API_URL, "https://api.coinpay.com");
  },
} as const;

// ─── WebAuthn Config ──────────────────────────────────────────────

export const webauthnConfig = {
  get rpId() {
    return required("WEBAUTHN_RP_ID", process.env.WEBAUTHN_RP_ID);
  },
  get rpOrigin() {
    return required("WEBAUTHN_RP_ORIGIN", process.env.WEBAUTHN_RP_ORIGIN);
  },
  get rpName() {
    return "CoinPay Auth App";
  },
} as const;

// ─── Session Config ───────────────────────────────────────────────

export const sessionConfig = {
  get secret() {
    return required("SESSION_SECRET", process.env.SESSION_SECRET);
  },
  cookieName: "coinpay_session",
  maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
  get cookieOptions() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: this.maxAgeSeconds,
    };
  },
} as const;

// ─── App Config ───────────────────────────────────────────────────

export const appConfig = {
  get url() {
    return optional("NEXT_PUBLIC_APP_URL", process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000");
  },
} as const;