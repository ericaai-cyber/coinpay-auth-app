"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { SessionData } from "@/types";

export default function DashboardPage() {
  const { session, loading, logout } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner w-8 h-8" style={{ color: "var(--primary)" }} />
      </div>
    );
  }

  if (!session) {
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <a href="/" className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--primary)" }}>
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            CoinPay Auth
          </a>
          <div className="flex items-center gap-4">
            <a href="/dashboard" className="text-sm font-medium" style={{ color: "var(--primary)" }}>Dashboard</a>
            <a href="/passkeys" className="text-sm font-medium hover:underline" style={{ color: "var(--secondary)" }}>Passkeys</a>
            <button onClick={logout} className="text-sm font-medium text-red-500 hover:text-red-600">
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto px-4 py-8 w-full">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            Welcome back, {session.user.name || session.user.email.split("@")[0]}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--secondary)" }}>
            You&apos;re authenticated via <span className="font-medium">{session.user.auth_method === "coinpay_oauth" ? "CoinPay OAuth" : "WebAuthn Passkey"}</span>
          </p>
        </div>

        {/* Profile Card */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--foreground)" }}>Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProfileField label="User ID" value={session.user.id} />
            <ProfileField label="Email" value={session.user.email} />
            <ProfileField label="Name" value={session.user.name || "—"} />
            <ProfileField label="Auth Method" value={session.user.auth_method === "coinpay_oauth" ? "CoinPay OAuth" : "WebAuthn Passkey"} />
            {session.user.coinpay_id && (
              <ProfileField label="CoinPay ID" value={session.user.coinpay_id} />
            )}
            {session.user.wallet_address && (
              <ProfileField label="Wallet Address" value={session.user.wallet_address} />
            )}
            <ProfileField
              label="Session Expires"
              value={session.expires_at ? new Date(session.expires_at * 1000).toLocaleString() : "—"}
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "var(--primary-light)" }}>
                <svg className="w-5 h-5" style={{ color: "var(--primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </div>
              <h3 className="font-semibold" style={{ color: "var(--foreground)" }}>Manage Passkeys</h3>
            </div>
            <p className="text-sm mb-4" style={{ color: "var(--secondary)" }}>
              Add, view, or remove your registered passkeys for passwordless authentication.
            </p>
            <a href="/passkeys" className="btn-primary text-sm inline-block">
              Manage Passkeys →
            </a>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-50">
                <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </div>
              <h3 className="font-semibold" style={{ color: "var(--foreground)" }}>Sign Out</h3>
            </div>
            <p className="text-sm mb-4" style={{ color: "var(--secondary)" }}>
              End your session and revoke your CoinPay refresh token.
            </p>
            <button onClick={logout} className="btn-danger text-sm">
              Sign Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--secondary)" }}>
        {label}
      </dt>
      <dd className="mt-1 text-sm font-mono break-all" style={{ color: "var(--foreground)" }}>
        {value}
      </dd>
    </div>
  );
}