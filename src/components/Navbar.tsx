"use client";

import { useAuth } from "./AuthProvider";

export function Navbar() {
  const { session, logout, loading } = useAuth();

  return (
    <nav className="border-b" style={{ borderColor: "var(--border)" }}>
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <a href="/" className="text-xl font-bold flex items-center gap-2" style={{ color: "var(--primary)" }}>
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          CoinPay Auth
        </a>

        <div className="flex items-center gap-4">
          {loading ? (
            <div className="spinner" />
          ) : session ? (
            <>
              <span className="text-sm" style={{ color: "var(--secondary)" }}>
                {session.user.email}
              </span>
              <a
                href="/dashboard"
                className="text-sm font-medium hover:underline"
                style={{ color: "var(--primary)" }}
              >
                Dashboard
              </a>
              <a
                href="/passkeys"
                className="text-sm font-medium hover:underline"
                style={{ color: "var(--primary)" }}
              >
                Passkeys
              </a>
              <button
                onClick={logout}
                className="text-sm font-medium text-red-500 hover:text-red-600"
              >
                Sign Out
              </button>
            </>
          ) : (
            <a
              href="/"
              className="btn-primary text-sm !px-4 !py-2"
            >
              Sign In
            </a>
          )}
        </div>
      </div>
    </nav>
  );
}