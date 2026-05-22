"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { registerPasskey, authenticateWithPasskey, isWebAuthNSupported } from "@/lib/webauthn-client";

export default function HomePage() {
  const { session, loading } = useAuth();
  const [oauthLoading, setOauthLoading] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [passkeyRegisterMode, setPasskeyRegisterMode] = useState(false);
  const [passkeyName, setPasskeyName] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Redirect if already authenticated
  if (!loading && session) {
    if (typeof window !== "undefined") {
      window.location.href = "/dashboard";
    }
    return null;
  }

  const handleCoinPayLogin = async () => {
    setOauthLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login/coinpay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error_description || "Failed to initiate login");
      }
      const { login_url } = await res.json();
      window.location.href = login_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setOauthLoading(false);
    }
  };

  const handlePasskeyLogin = async () => {
    setPasskeyLoading(true);
    setError(null);
    try {
      await authenticateWithPasskey();
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey login failed");
      setPasskeyLoading(false);
    }
  };

  const handlePasskeyRegister = async () => {
    setPasskeyLoading(true);
    setError(null);
    try {
      await registerPasskey(passkeyName || undefined);
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey registration failed");
      setPasskeyLoading(false);
    }
  };

  const webAuthnSupported = isWebAuthNSupported();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full space-y-8">
          {/* Logo and Title */}
          <div className="text-center">
            <div className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: "var(--primary-light)" }}>
              <svg className="w-8 h-8" style={{ color: "var(--primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold" style={{ color: "var(--foreground)" }}>
              Welcome to CoinPay Auth
            </h1>
            <p className="mt-2 text-base" style={{ color: "var(--secondary)" }}>
              Secure authentication powered by CoinPay OAuth 2.0 & WebAuthn passkeys
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg p-4 text-sm text-red-800 bg-red-50 border border-red-200">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span>{error}</span>
              </div>
            </div>
          )}

          {/* Auth Buttons */}
          <div className="space-y-4">
            {/* CoinPay OAuth Button */}
            <button
              onClick={handleCoinPayLogin}
              disabled={oauthLoading || passkeyLoading}
              className="btn-primary w-full flex items-center justify-center gap-3"
            >
              {oauthLoading ? (
                <span className="spinner" />
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="10" />
                  <text x="12" y="16" textAnchor="middle" fontSize="10" fill="white" fontWeight="bold">C</text>
                </svg>
              )}
              Sign in with CoinPay
            </button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t" style={{ borderColor: "var(--border)" }}></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white" style={{ color: "var(--secondary)" }}>
                  or
                </span>
              </div>
            </div>

            {/* WebAuthn / Passkey Section */}
            {webAuthnSupported ? (
              <>
                {!passkeyRegisterMode ? (
                  <div className="space-y-3">
                    <button
                      onClick={handlePasskeyLogin}
                      disabled={oauthLoading || passkeyLoading}
                      className="btn-secondary w-full flex items-center justify-center gap-3"
                    >
                      {passkeyLoading ? (
                        <span className="spinner" />
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                      )}
                      Sign in with Passkey
                    </button>
                    <button
                      onClick={() => setPasskeyRegisterMode(true)}
                      disabled={oauthLoading || passkeyLoading}
                      className="w-full text-sm font-medium hover:underline"
                      style={{ color: "var(--primary)" }}
                    >
                      Don&apos;t have a passkey? Register one
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Passkey name (e.g., &quot;My Phone&quot;)"
                      value={passkeyName}
                      onChange={(e) => setPasskeyName(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border text-sm"
                      style={{ borderColor: "var(--border)", background: "var(--card-bg)" }}
                    />
                    <button
                      onClick={handlePasskeyRegister}
                      disabled={oauthLoading || passkeyLoading}
                      className="btn-primary w-full flex items-center justify-center gap-3"
                    >
                      {passkeyLoading ? <span className="spinner" /> : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      )}
                      Register New Passkey
                    </button>
                    <button
                      onClick={() => { setPasskeyRegisterMode(false); setError(null); }}
                      className="w-full text-sm text-center"
                      style={{ color: "var(--secondary)" }}
                    >
                      ← Back to login
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-lg p-4 text-sm text-amber-800 bg-amber-50 border border-amber-200">
                <p className="font-medium">Passkeys not supported</p>
                <p className="mt-1">Your browser doesn&apos;t support WebAuthn. Please use CoinPay OAuth to sign in.</p>
              </div>
            )}
          </div>

          {/* Security Notice */}
          <div className="text-center text-xs" style={{ color: "var(--secondary)" }}>
            <div className="flex items-center justify-center gap-1 mb-1">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Secured with PKCE &amp; WebAuthn
            </div>
            <p>Your credentials are protected with industry-standard security protocols.</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs" style={{ color: "var(--secondary)" }}>
        © {new Date().getFullYear()} CoinPay Auth Demo. Powered by CoinPay OAuth 2.0 &amp; WebAuthn.
      </footer>
    </div>
  );
}