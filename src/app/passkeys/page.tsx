"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { registerPasskey, isWebAuthNSupported } from "@/lib/webauthn-client";
import type { PasskeyInfo } from "@/types";

export default function PasskeysPage() {
  const { session, loading, logout } = useAuth();
  const [passkeys, setPasskeys] = useState<PasskeyInfo[]>([]);
  const [fetching, setFetching] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [passkeyName, setPasskeyName] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchPasskeys = async () => {
    try {
      setFetching(true);
      const res = await fetch("/api/webauthn/passkeys", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setPasskeys(data.passkeys || []);
      } else {
        setError("Failed to load passkeys");
      }
    } catch {
      setError("Failed to load passkeys");
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (mounted && session) {
      fetchPasskeys();
    }
  }, [mounted, session]);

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

  const handleRegister = async () => {
    setRegistering(true);
    setError(null);
    setSuccess(null);
    try {
      await registerPasskey(passkeyName || undefined);
      setSuccess("Passkey registered successfully!");
      setPasskeyName("");
      setShowRegister(false);
      await fetchPasskeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setRegistering(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the passkey "${name}"? This action cannot be undone.`)) {
      return;
    }
    setDeleting(id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/webauthn/passkeys/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setSuccess("Passkey deleted successfully!");
        await fetchPasskeys();
      } else {
        const data = await res.json();
        setError(data.error_description || "Failed to delete passkey");
      }
    } catch {
      setError("Failed to delete passkey");
    } finally {
      setDeleting(null);
    }
  };

  const webAuthnSupported = isWebAuthNSupported();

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
            <a href="/dashboard" className="text-sm font-medium hover:underline" style={{ color: "var(--secondary)" }}>Dashboard</a>
            <span className="text-sm font-medium" style={{ color: "var(--primary)" }}>Passkeys</span>
            <button onClick={logout} className="text-sm font-medium text-red-500 hover:text-red-600">Sign Out</button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Manage Passkeys</h1>
            <p className="text-sm mt-1" style={{ color: "var(--secondary)" }}>
              Add, view, or remove passkeys for passwordless authentication
            </p>
          </div>
          {webAuthnSupported && (
            <button
              onClick={() => setShowRegister(!showRegister)}
              className="btn-primary text-sm"
            >
              + Add Passkey
            </button>
          )}
        </div>

        {/* Messages */}
        {error && (
          <div className="rounded-lg p-4 mb-4 text-sm text-red-800 bg-red-50 border border-red-200">
            ❌ {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg p-4 mb-4 text-sm text-green-800 bg-green-50 border border-green-200">
            ✅ {success}
          </div>
        )}

        {/* Register Form */}
        {showRegister && webAuthnSupported && (
          <div className="card mb-6">
            <h3 className="font-semibold mb-3" style={{ color: "var(--foreground)" }}>Register New Passkey</h3>
            <p className="text-sm mb-4" style={{ color: "var(--secondary)" }}>
              Give your passkey a name so you can identify it later (e.g., &quot;iPhone&quot;, &quot;YubiKey&quot;).
            </p>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Passkey name (optional)"
                value={passkeyName}
                onChange={(e) => setPasskeyName(e.target.value)}
                className="flex-1 px-4 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--border)", background: "var(--card-bg)" }}
                onKeyDown={(e) => e.key === "Enter" && handleRegister()}
              />
              <button
                onClick={handleRegister}
                disabled={registering}
                className="btn-primary text-sm"
              >
                {registering ? <span className="spinner" /> : "Register"}
              </button>
              <button
                onClick={() => { setShowRegister(false); setPasskeyName(""); }}
                className="btn-secondary text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Passkeys List */}
        {fetching ? (
          <div className="flex items-center justify-center py-12">
            <div className="spinner w-8 h-8" style={{ color: "var(--primary)" }} />
          </div>
        ) : passkeys.length === 0 ? (
          <div className="card text-center py-12">
            <svg className="mx-auto w-12 h-12 mb-4" style={{ color: "var(--secondary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
            <h3 className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>No passkeys yet</h3>
            <p className="text-sm" style={{ color: "var(--secondary)" }}>
              {webAuthnSupported
                ? "Add a passkey to enable passwordless sign-in."
                : "Your browser doesn't support WebAuthn passkeys."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {passkeys.map((passkey) => (
              <div key={passkey.id} className="card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: "var(--primary-light)" }}>
                    <svg className="w-5 h-5" style={{ color: "var(--primary)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-sm" style={{ color: "var(--foreground)" }}>
                      {passkey.name || "Unnamed Passkey"}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="badge badge-info">{passkey.deviceType}</span>
                      <span className="text-xs" style={{ color: "var(--secondary)" }}>
                        Created {new Date(passkey.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs font-mono mt-0.5" style={{ color: "var(--secondary)" }}>
                      ID: {passkey.id.slice(0, 16)}…
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(passkey.id, passkey.name)}
                  disabled={deleting === passkey.id}
                  className="btn-danger text-xs !px-3 !py-1.5"
                >
                  {deleting === passkey.id ? <span className="spinner" /> : "Delete"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Fallback Notice */}
        <div className="mt-8 p-4 rounded-lg border border-amber-200 bg-amber-50">
          <h3 className="text-sm font-semibold text-amber-800 mb-1">🔐 Lost Your Device?</h3>
          <p className="text-xs text-amber-700">
            If you&apos;ve lost access to all your passkeys, you can sign in using CoinPay OAuth instead.
            We recommend registering at least two passkeys on different devices for redundancy.
          </p>
        </div>
      </main>
    </div>
  );
}