"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Feedback, SiteFooter, SiteHeader } from "@bookrate/ui";
import type { UserProfileData } from "@bookrate/types";
import { ApiClientError, apiClient } from "../../lib/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [image, setImage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const imagePreviewUrl = (() => {
    if (!image) {
      return null;
    }

    try {
      const url = new URL(image);
      return url.protocol === "http:" || url.protocol === "https:"
        ? image
        : null;
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    const controller = new AbortController();
    apiClient
      .currentUserProfile(controller.signal)
      .then((result) => {
        setProfile(result);
        setName(result.name ?? "");
        setBio(result.bio ?? "");
        setImage(result.image ?? "");
        setLoadError(null);
      })
      .catch((err: unknown) => {
        setLoadError(
          err instanceof ApiClientError && err.status === 401
            ? "Silakan masuk untuk mengelola profil Anda."
            : err instanceof Error
              ? err.message
              : "Profil Anda tidak dapat dimuat.",
        );
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    setProfileSaved(false);

    try {
      const result = await apiClient.updateCurrentUserProfile({
        name,
        bio,
        image: image || null,
      });
      setProfile(result);
      setName(result.name ?? "");
      setBio(result.bio ?? "");
      setImage(result.image ?? "");
      setProfileSaved(true);
    } catch (err: unknown) {
      setProfileError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Profil gagal diperbarui.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru belum cocok.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError(
        "Kata sandi baru harus berbeda dari kata sandi saat ini.",
      );
      return;
    }

    setSavingPassword(true);
    try {
      await apiClient.auth.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
    } catch (err: unknown) {
      setPasswordError(
        err instanceof ApiClientError && err.code === "INVALID_CURRENT_PASSWORD"
          ? "Kata sandi saat ini tidak sesuai."
          : err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Kata sandi gagal diperbarui.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
              Ruang pribadi
            </p>
            <h1 className="mt-2 font-serif text-4xl tracking-tight">
              Pengaturan akun
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
              Atur identitas pembaca dan jaga akun tetap aman dari satu tempat.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="shrink-0 text-sm font-medium text-forest hover:underline"
          >
            Kembali ke dashboard
          </Link>
        </div>

        {loading ? (
          <Feedback status="loading" title="Memuat profil Anda..." />
        ) : loadError ? (
          <Feedback status="error" title={loadError} />
        ) : (
          <div className="space-y-6">
            <form
              onSubmit={handleSubmit}
              className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm"
            >
              <div className="border-b border-border bg-gradient-to-r from-forest/10 via-surface to-amber-100/50 px-6 py-5 sm:px-8">
                <h2 className="font-serif text-2xl">Profil pembaca</h2>
                <p className="mt-1 text-sm text-muted">
                  Tampilkan siapa Anda kepada komunitas BookRate.
                </p>
              </div>
              <div className="space-y-5 p-6 sm:p-8">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-forest to-emerald-500 text-2xl font-semibold text-white ring-4 ring-forest/10">
                    {imagePreviewUrl ? (
                      <Image
                        alt="Foto profil"
                        src={imagePreviewUrl}
                        width={96}
                        height={96}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (name.trim().charAt(0) || "B").toUpperCase()
                    )}
                  </div>
                  <label className="block min-w-0 flex-1">
                    <span className="mb-2 block text-sm font-medium">
                      Tautan foto profil
                    </span>
                    <input
                      type="url"
                      maxLength={2048}
                      className="w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15"
                      value={image}
                      onChange={(event) => setImage(event.target.value)}
                      placeholder="https://contoh.com/foto-anda.jpg"
                    />
                    <span className="mt-1.5 block text-xs text-muted">
                      Gunakan tautan gambar HTTPS atau HTTP. Kosongkan untuk
                      memakai inisial nama.
                    </span>
                  </label>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">Nama</span>
                    <input
                      required
                      maxLength={80}
                      className="w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">
                      Email akun
                    </span>
                    <input
                      type="email"
                      readOnly
                      value={profile?.email ?? ""}
                      className="w-full cursor-not-allowed rounded-xl border border-border bg-page/70 px-3 py-2.5 text-muted"
                    />
                    <span className="mt-1.5 block text-xs text-muted">
                      Email login tidak dapat diubah tanpa proses verifikasi.
                    </span>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Bio</span>
                  <textarea
                    maxLength={500}
                    className="min-h-28 w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15"
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                    placeholder="Ceritakan genre favorit atau perjalanan membaca Anda."
                  />
                  <span className="mt-1.5 block text-right text-xs text-muted">
                    {bio.length}/500
                  </span>
                </label>

                {profileError ? (
                  <Feedback status="error" title={profileError} />
                ) : null}
                {profileSaved ? (
                  <p role="status" className="text-sm font-medium text-forest">
                    Profil berhasil diperbarui.
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-4 border-t border-border pt-5">
                  <button
                    type="submit"
                    className="rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={savingProfile}
                  >
                    {savingProfile ? "Menyimpan..." : "Simpan profil"}
                  </button>
                  {profile ? (
                    <p className="text-sm text-muted">
                      Anggota sejak{" "}
                      {new Date(profile.joinedAt).toLocaleDateString("id-ID")}
                    </p>
                  ) : null}
                </div>
              </div>
            </form>

            <form
              onSubmit={handlePasswordSubmit}
              className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm"
            >
              <div className="border-b border-border bg-gradient-to-r from-sky-100/70 via-surface to-violet-100/60 px-6 py-5 sm:px-8">
                <h2 className="font-serif text-2xl">Keamanan kata sandi</h2>
                <p className="mt-1 text-sm text-muted">
                  Perbarui kata sandi secara berkala agar akun tetap
                  terlindungi.
                </p>
              </div>
              <div className="space-y-5 p-6 sm:p-8">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">
                    Kata sandi saat ini
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    maxLength={128}
                    className="w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15 sm:max-w-md"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">
                      Kata sandi baru
                    </span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={12}
                      maxLength={128}
                      required
                      className="w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                    />
                    <span className="mt-1.5 block text-xs text-muted">
                      Minimal 12 karakter.
                    </span>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">
                      Ulangi kata sandi baru
                    </span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      minLength={12}
                      maxLength={128}
                      required
                      className="w-full rounded-xl border border-border bg-page px-3 py-2.5 outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                    />
                  </label>
                </div>

                {passwordError ? (
                  <Feedback status="error" title={passwordError} />
                ) : null}
                {passwordSaved ? (
                  <p role="status" className="text-sm font-medium text-forest">
                    Kata sandi berhasil diperbarui. Sesi di perangkat lain telah
                    dikeluarkan.
                  </p>
                ) : null}

                <div className="border-t border-border pt-5">
                  <button
                    type="submit"
                    className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={savingPassword}
                  >
                    {savingPassword ? "Memperbarui..." : "Perbarui kata sandi"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
