"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { user, authLoading, refreshAuth } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Gagal masuk. Periksa kembali email dan kata sandi.");
        return;
      }
      await refreshAuth();
      router.replace("/");
    } catch {
      setError("Koneksi ke server gagal. Periksa jaringan lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen blueprint-canvas flex items-center justify-center p-4 sm:p-6">
      <main id="main-content" className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <svg width="32" height="32" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="24" height="24" rx="6" stroke="currentColor" strokeWidth="1.75" />
            <path d="M9 19V11M14 19V8M19 19V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="14" cy="8" r="2" fill="#bfff5a" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <div>
            <p className="text-lg font-semibold tracking-tight">SKD Lab</p>
            <p className="text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}>
              Personal CPNS Learning Tracker
            </p>
          </div>
        </div>

        <section className="instrument-card p-6 sm:p-8 space-y-5">
          <div>
            <p className="eyebrow">AUTENTIKASI</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Masuk ke SKD Lab</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
              Lanjutkan pencatatan latihan, tryout, dan analitik SKD milikmu.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="p-3.5 rounded-2xl border flex items-start gap-2.5 text-sm"
              style={{
                backgroundColor: "var(--tint-negative)",
                borderColor: "var(--status-negative)",
                color: "var(--status-negative)",
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium mb-1.5">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="input-control"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium mb-1.5">
                Kata sandi
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="input-control pr-12"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl"
                  style={{ color: "var(--text-muted)" }}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full min-h-[48px] text-sm"
            >
              {submitting ? "Memproses..." : "Masuk"}
            </button>
          </form>

          <p className="text-sm text-center pt-2 border-t" style={{ borderColor: "var(--divider)", color: "var(--text-secondary)" }}>
            Belum punya akun?{" "}
            <Link href="/register" className="font-medium underline" style={{ color: "var(--link)" }}>
              Buat akun baru
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
