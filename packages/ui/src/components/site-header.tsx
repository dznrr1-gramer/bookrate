"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  LockKeyhole,
  LogOut,
  Mail,
  Menu,
  UserCircle2,
  UserRound,
} from "lucide-react";
import { Button } from "./button";
import { Field } from "./field";

const navigation = [
  { href: "/books", label: "Jelajahi" },
  { href: "/#pilihan", label: "Pilihan pembaca" },
  { href: "/#tentang", label: "Tentang" },
];

type AuthMode = "login" | "register";

type SessionUser = {
  id: string;
  email: string | null;
  name: string | null;
  role: "USER" | "ADMIN";
};

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production"
    ? "/api/v1"
    : "http://localhost:4000/api/v1");

export function SiteHeader() {
  const [authUser, setAuthUser] = useState<SessionUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadSession() {
      try {
        const response = await fetch(`${apiBaseUrl}/auth/session`, {
          credentials: "include",
        });

        if (!isActive) {
          return;
        }

        if (response.status === 401) {
          setAuthUser(null);
          return;
        }

        if (!response.ok) {
          setAuthUser(null);
          return;
        }

        const payload = (await response.json()) as { user?: SessionUser };
        setAuthUser(payload.user ?? null);
      } catch {
        if (isActive) {
          setAuthUser(null);
        }
      }
    }

    void loadSession();

    return () => {
      isActive = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setAuthError(null);

    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload =
        authMode === "login"
          ? { email: form.email, password: form.password }
          : {
              name: form.name,
              email: form.email,
              password: form.password,
            };

      const response = await fetch(`${apiBaseUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorPayload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        };
        throw new Error(
          errorPayload?.error?.message ?? "Gagal masuk ke akun BookRate.",
        );
      }

      const result = (await response.json()) as { user?: SessionUser };
      setAuthUser(result.user ?? null);
      window.dispatchEvent(new Event("bookrate:auth-change"));
      setAuthOpen(false);
      setForm({ name: "", email: "", password: "" });
      setAuthMode("login");
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : "Sesi tidak dapat dibuat saat ini.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch(`${apiBaseUrl}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setAuthUser(null);
      window.dispatchEvent(new Event("bookrate:auth-change"));
    }
  }

  return (
    <>
      <header className="border-b border-border bg-page">
        <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            aria-label="BookRate, beranda"
            className="ui-focus-ring inline-flex shrink-0 items-center gap-2.5 rounded-lg"
            href="/"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-forest text-white">
              <BookOpen aria-hidden="true" className="size-5" />
            </span>
            <span className="text-xl font-semibold tracking-tight text-ink">
              bookrate
            </span>
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-medium text-muted md:flex"
          >
            {navigation.map((item) => (
              <a
                className="ui-focus-ring rounded-sm transition-colors hover:text-forest"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {authUser ? (
              <>
                <a
                  className="ui-focus-ring hidden rounded-full px-3 py-2 text-sm font-medium text-ink hover:text-forest sm:inline-flex"
                  href="/dashboard"
                >
                  Dashboard
                </a>
                <a
                  className="ui-focus-ring hidden rounded-full px-3 py-2 text-sm font-medium text-ink hover:text-forest sm:inline-flex"
                  href="/profile"
                >
                  Profil
                </a>
                <Button
                  variant="secondary"
                  onClick={handleLogout}
                  className="gap-2"
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  Keluar
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  className="hidden sm:inline-flex"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthOpen(true);
                  }}
                >
                  Masuk
                </Button>
                <Button
                  onClick={() => {
                    setAuthMode("register");
                    setAuthOpen(true);
                  }}
                >
                  Gabung gratis
                </Button>
              </>
            )}

            <details className="relative md:hidden">
              <summary
                aria-label="Buka navigasi"
                className="ui-focus-ring flex size-11 cursor-pointer list-none items-center justify-center rounded-full border border-border bg-surface text-ink [&::-webkit-details-marker]:hidden"
              >
                <Menu aria-hidden="true" className="size-5" />
              </summary>
              <nav
                aria-label="Navigasi seluler"
                className="absolute right-0 top-14 z-20 flex min-w-52 flex-col gap-1 rounded-2xl border border-border bg-surface p-2 shadow-lg"
              >
                {navigation.map((item) => (
                  <a
                    className="ui-focus-ring rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
                    href={item.href}
                    key={item.href}
                  >
                    {item.label}
                  </a>
                ))}
                {authUser ? (
                  <>
                    <a
                      className="ui-focus-ring rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
                      href="/dashboard"
                    >
                      Dashboard
                    </a>
                    <a
                      className="ui-focus-ring rounded-xl px-3 py-2.5 text-sm text-ink hover:bg-surface-muted"
                      href="/profile"
                    >
                      Profil
                    </a>
                    <button
                      className="ui-focus-ring rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                      onClick={handleLogout}
                      type="button"
                    >
                      Keluar
                    </button>
                  </>
                ) : (
                  <button
                    className="ui-focus-ring rounded-xl px-3 py-2.5 text-left text-sm text-ink hover:bg-surface-muted"
                    onClick={() => {
                      setAuthMode("login");
                      setAuthOpen(true);
                    }}
                    type="button"
                  >
                    Masuk
                  </button>
                )}
              </nav>
            </details>
          </div>
        </div>
      </header>

      {authOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
                  {authMode === "login" ? "Masuk" : "Daftar"}
                </p>
                <h2 className="mt-2 font-serif text-2xl">
                  {authMode === "login"
                    ? "Selamat datang kembali"
                    : "Buat akun baru"}
                </h2>
              </div>
              <button
                className="ui-focus-ring rounded-full border border-border px-2 py-1 text-sm text-muted"
                onClick={() => setAuthOpen(false)}
                type="button"
              >
                Tutup
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {authMode === "register" ? (
                <Field
                  id="auth-name"
                  icon={
                    <UserRound
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted"
                    />
                  }
                  label="Nama lengkap"
                  placeholder="Nama lengkap"
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              ) : null}

              <Field
                id="auth-email"
                icon={
                  <Mail
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted"
                  />
                }
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />

              <Field
                id="auth-password"
                icon={
                  <LockKeyhole
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted"
                  />
                }
                label="Password"
                type="password"
                placeholder="Minimal 12 karakter"
                value={form.password}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
              />

              {authError ? (
                <p className="rounded-xl border border-danger/40 bg-danger/5 px-3 py-2 text-sm text-danger">
                  {authError}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  className="text-sm font-medium text-muted hover:text-forest"
                  onClick={() =>
                    setAuthMode((current) =>
                      current === "login" ? "register" : "login",
                    )
                  }
                  type="button"
                >
                  {authMode === "login"
                    ? "Buat akun baru"
                    : "Sudah punya akun? Masuk"}
                </button>
                <Button disabled={submitting} type="submit">
                  {submitting
                    ? authMode === "login"
                      ? "Memasuki..."
                      : "Mendaftar..."
                    : authMode === "login"
                      ? "Masuk"
                      : "Daftar"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
