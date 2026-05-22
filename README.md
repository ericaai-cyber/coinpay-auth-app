# CoinPay Auth App

A production-grade Next.js application implementing **CoinPay OAuth 2.0 + WebAuthn (Passkey)** authentication. Built as a real, deployable integration — not a demo.

## Features

### CoinPay OAuth 2.0 / OIDC
- **PKCE (Proof Key for Code Exchange)** — every login uses S256 code challenge
- **State parameter verification** — CSRF protection on all callbacks
- **JWT ID token verification** — signature validated against CoinPay JWKS
- **Token exchange** — authorization code → access + refresh + ID tokens
- **Token revocation** — logout revokes the refresh token at CoinPay
- **Session management** — HTTP-only, signed JWT cookies

### WebAuthn / Passkey Authentication
- **Registration flow** — begin → browser `navigator.credentials.create` → finish
- **Authentication flow** — begin → browser `navigator.credentials.get` → finish
- **Passkey management** — list, name, and delete registered passkeys
- **Multiple passkeys per user** — register on different devices for redundancy
- **Device recovery fallback** — sign in with CoinPay OAuth if all passkeys are lost
- Uses `@simplewebauthn/browser` + `@simplewebauthn/server` libraries

## Tech Stack

- **Next.js 15** — App Router, React Server Components
- **TypeScript** — strict mode, no `any` types
- **Tailwind CSS** — utility-first styling
- **jose** — JWT signing, verification, JWKS
- **@simplewebauthn** — WebAuthn server + browser helpers
- **uuid** — unique ID generation

## Prerequisites

- Node.js 18+ 
- A CoinPay developer account with OAuth client credentials
- A domain with HTTPS (WebAuthn requires a secure context)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy the environment template
cp .env.example .env.local

# 3. Edit .env.local with your CoinPay credentials
#    - COINPAY_OAUTH_CLIENT_ID (from CoinPay developer portal)
#    - COINPAY_OAUTH_CLIENT_SECRET (from CoinPay developer portal)
#    - SESSION_SECRET (generate with: openssl rand -base64 32)

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `COINPAY_OAUTH_CLIENT_ID` | ✅ | OAuth client ID from CoinPay |
| `COINPAY_OAUTH_CLIENT_SECRET` | ✅ | OAuth client secret from CoinPay |
| `COINPAY_OAUTH_REDIRECT_URI` | ✅ | Callback URL (e.g., `https://example-business.com/api/auth/callback/coinpay`) |
| `COINPAY_OAUTH_ISSUER` | ✅ | CoinPay auth issuer URL (default: `https://auth.coinpay.com`) |
| `COINPAY_API_KEY` | ❌ | CoinPay API key (for future API calls) |
| `COINPAY_API_URL` | ❌ | CoinPay API base URL |
| `WEBAUTHN_RP_ID` | ✅ | WebAuthn Relying Party ID (domain, e.g., `example-business.com`) |
| `WEBAUTHN_RP_ORIGIN` | ✅ | WebAuthn Relying Party origin (e.g., `https://example-business.com`) |
| `SESSION_SECRET` | ✅ | JWT signing secret (min 32 chars, generate with `openssl rand -base64 32`) |
| `NEXT_PUBLIC_APP_URL` | ❌ | Public app URL for redirects (default: `http://localhost:3000`) |

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                          # Root layout with AuthProvider
│   ├── page.tsx                            # Landing page (login)
│   ├── dashboard/page.tsx                  # Authenticated dashboard
│   ├── passkeys/page.tsx                   # Passkey management
│   └── api/
│       ├── auth/
│       │   ├── login/coinpay/route.ts     # POST → initiate CoinPay OAuth + PKCE
│       │   ├── callback/coinpay/route.ts  # GET → handle OAuth callback
│       │   ├── logout/route.ts            # POST → revoke token + clear session
│       │   └── session/route.ts           # GET → current session info
│       └── webauthn/
│           ├── register/
│           │   ├── begin/route.ts          # POST → start passkey registration
│           │   └── finish/route.ts         # POST → complete passkey registration
│           ├── login/
│           │   ├── begin/route.ts          # POST → start passkey authentication
│           │   └── finish/route.ts         # POST → complete passkey authentication
│           └── passkeys/
│               ├── route.ts               # GET → list user's passkeys
│               └── [id]/route.ts          # DELETE → remove a passkey
├── components/
│   ├── AuthProvider.tsx                    # React context for auth state
│   └── Navbar.tsx                          # Navigation bar
├── lib/
│   ├── index.ts                            # Barrel exports
│   ├── config.ts                           # Environment configuration
│   ├── pkce.ts                             # PKCE code verifier/challenge generation
│   ├── oauth-client.ts                     # CoinPay token exchange + JWT verification
│   ├── session.ts                          # JWT session creation/verification/cookies
│   ├── webauthn-server.ts                  # Server-side WebAuthn registration/auth
│   ├── webauthn-client.ts                  # Browser-side WebAuthn helpers
│   ├── credential-store.ts                 # Credential storage (swap for DB in prod)
│   └── challenge-store.ts                  # Temporary state/challenge storage
└── types/
    └── index.ts                            # All TypeScript interfaces
```

## API Routes

### OAuth 2.0 Flow

1. **`POST /api/auth/login/coinpay`** — Initiates login. Returns `{ login_url, state }`. Client redirects user to `login_url`.

2. **`GET /api/auth/callback/coinpay?code=...&state=...`** — CoinPay redirects here after user authorizes. Verifies state, exchanges code for tokens, verifies ID token, creates session, redirects to dashboard.

3. **`POST /api/auth/logout`** — Revokes CoinPay refresh token and destroys session cookie.

4. **`GET /api/auth/session`** — Returns current session data (for client-side use).

### WebAuthn Flow

#### Registration
1. **`POST /api/webauthn/register/begin`** — Returns `PublicKeyCredentialCreationOptions`. Browser calls `navigator.credentials.create()`.
2. **`POST /api/webauthn/register/finish`** — Sends credential response. Server verifies and stores it.

#### Authentication
1. **`POST /api/webauthn/login/begin`** — Returns `PublicKeyCredentialRequestOptions`. Browser calls `navigator.credentials.get()`.
2. **`POST /api/webauthn/login/finish`** — Sends credential response. Server verifies and creates session.

#### Passkey Management
- **`GET /api/webauthn/passkeys`** — Lists all passkeys for the current user.
- **`DELETE /api/webauthn/passkeys/[id]`** — Deletes a specific passkey.

## Production Deployment

### HTTPS Requirement
WebAuthn **requires** HTTPS (or localhost for development). Ensure your production domain has a valid TLS certificate.

### Domain Configuration
Set `WEBAUTHN_RP_ID` to your domain (e.g., `example-business.com`) and `WEBAUTHN_RP_ORIGIN` to your full origin (e.g., `https://example-business.com`).

### Database Migration
The in-memory stores (`credential-store.ts`, `challenge-store.ts`) are for development. For production, replace them with:

- **Credentials** → PostgreSQL, MySQL, or MongoDB
- **Challenges/OAuth state** → Redis (with TTL)

The interfaces are simple — each function does one thing, making the swap straightforward.

### CoinPay OAuth Setup
1. Register at the CoinPay developer portal
2. Create an OAuth client with redirect URI set to your domain's `/api/auth/callback/coinpay`
3. Copy the client ID and secret to your `.env.local`

## Security

- ✅ PKCE on every OAuth flow (S256 code challenge)
- ✅ State parameter verification (CSRF protection)
- ✅ JWT ID token verification against CoinPay JWKS
- ✅ HTTP-only, signed session cookies
- ✅ Refresh token revocation on logout
- ✅ WebAuthn challenge consumption (one-time use)
- ✅ No sensitive data in client-side storage
- ✅ Proper TypeScript types throughout (no `any`)

## License

MIT