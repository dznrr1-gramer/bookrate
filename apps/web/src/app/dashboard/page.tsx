"use client";

import { useEffect, useState } from "react";
import { Button, Feedback, SiteFooter, SiteHeader } from "@bookrate/ui";
import Link from "next/link";
import type {
  ReadingStatus,
  UserDashboardData,
  UserDashboardFavorite,
  UserReadingListEntry,
} from "@bookrate/types";
import { ApiClientError, apiClient } from "../../lib/api";

export default function DashboardPage() {
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [readingList, setReadingList] = useState<UserReadingListEntry[]>([]);
  const [favorites, setFavorites] = useState<UserDashboardFavorite[]>([]);
  const [readingFilter, setReadingFilter] = useState<ReadingStatus | "ALL">(
    "ALL",
  );
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    apiClient
      .userDashboard(controller.signal)
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiClientError && err.status === 401) {
          setError("Silakan masuk untuk melihat dashboard Anda.");
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Dashboard tidak dapat dimuat.",
          );
        }
      })
      .finally(() => setLoading(false));

    apiClient
      .readingList(undefined, controller.signal)
      .then(setReadingList)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setCollectionError(
            err instanceof Error
              ? err.message
              : "Daftar bacaan tidak dapat dimuat.",
          );
        }
      });

    apiClient
      .favorites(controller.signal)
      .then(setFavorites)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setCollectionError(
            err instanceof Error ? err.message : "Favorit tidak dapat dimuat.",
          );
        }
      });

    return () => controller.abort();
  }, []);

  async function changeReadingStatus(
    entry: UserReadingListEntry,
    status: ReadingStatus,
  ) {
    setCollectionError(null);
    try {
      const updated = await apiClient.updateReadingListEntry(entry.id, {
        status,
      });
      setReadingList((current) =>
        current.map((item) => (item.id === entry.id ? updated : item)),
      );
      await refreshDashboard();
    } catch (err) {
      setCollectionError(
        err instanceof Error ? err.message : "Status bacaan gagal diperbarui.",
      );
    }
  }

  async function refreshDashboard() {
    try {
      setData(await apiClient.userDashboard());
    } catch (err) {
      setCollectionError(
        err instanceof Error
          ? `Perubahan tersimpan, tetapi statistik tidak dapat dimuat: ${err.message}`
          : "Perubahan tersimpan, tetapi statistik tidak dapat dimuat.",
      );
    }
  }

  async function removeReadingEntry(entry: UserReadingListEntry) {
    setCollectionError(null);
    try {
      await apiClient.removeReadingListEntry(entry.id);
      setReadingList((current) =>
        current.filter((item) => item.id !== entry.id),
      );
      await refreshDashboard();
    } catch (err) {
      setCollectionError(
        err instanceof Error ? err.message : "Buku gagal dihapus dari daftar.",
      );
    }
  }

  async function removeFavorite(favorite: UserDashboardFavorite) {
    setCollectionError(null);
    try {
      await apiClient.removeFavorite(favorite.book.id);
      setFavorites((current) =>
        current.filter((item) => item.id !== favorite.id),
      );
      await refreshDashboard();
    } catch (err) {
      setCollectionError(
        err instanceof Error ? err.message : "Favorit gagal dihapus.",
      );
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <header className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
              Dashboard
            </p>
            <h1 className="mt-2 font-serif text-4xl tracking-tight">
              Profil dan aktivitas saya
            </h1>
          </div>
        </header>

        {loading ? (
          <Feedback status="loading" title="Memuat dashboard Anda..." />
        ) : error ? (
          <Feedback status="error" title={error} />
        ) : data ? (
          <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Buku dibaca"
                value={String(data.stats.booksRead)}
              />
              <StatCard label="Review" value={String(data.stats.reviews)} />
              <StatCard
                label="Reading list"
                value={String(data.stats.readingList)}
              />
              <StatCard label="Favorit" value={String(data.stats.favorites)} />
            </section>

            <section
              aria-labelledby="reading-statistics-heading"
              className="mt-8 rounded-3xl border border-border bg-surface p-5"
            >
              <h2
                className="font-serif text-2xl"
                id="reading-statistics-heading"
              >
                Statistik membaca
              </h2>
              <p className="mt-2 text-sm text-muted">
                Buku dibaca berarti buku yang saat ini berstatus “Sudah dibaca”.
                Tren menunjukkan bulan terakhir status buku diubah menjadi
                “Sudah dibaca”, bukan riwayat penyelesaian historis.
              </p>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["WANT_TO_READ", "Ingin dibaca"],
                    ["CURRENTLY_READING", "Sedang dibaca"],
                    ["READ", "Sudah dibaca"],
                  ] as const
                ).map(([status, label]) => (
                  <li
                    className="rounded-2xl border border-border bg-page p-4"
                    key={status}
                  >
                    <p className="text-sm text-muted">{label}</p>
                    <p className="mt-1 text-2xl font-semibold">
                      {data.stats.readingListByStatus[status]}
                    </p>
                  </li>
                ))}
              </ul>
              <h3 className="mt-6 text-sm font-semibold">
                Aktivitas status “Sudah dibaca” — 6 bulan
              </h3>
              {data.completionTrend.some((month) => month.booksRead > 0) ? (
                <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.completionTrend.map((month) => {
                    const maxBooks = Math.max(
                      1,
                      ...data.completionTrend.map((item) => item.booksRead),
                    );
                    const percent = (month.booksRead / maxBooks) * 100;
                    return (
                      <li
                        className="rounded-xl border border-border bg-page p-3"
                        key={month.month}
                      >
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span>{month.month}</span>
                          <span>{month.booksRead} buku</span>
                        </div>
                        <div
                          aria-label={`${month.month}: ${month.booksRead} buku ditandai sudah dibaca`}
                          aria-valuemax={maxBooks}
                          aria-valuemin={0}
                          aria-valuenow={month.booksRead}
                          className="mt-2 h-2 overflow-hidden rounded-full bg-border"
                          role="meter"
                        >
                          <div
                            className="h-full rounded-full bg-forest"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-muted">
                  Belum ada perubahan status menjadi “Sudah dibaca” dalam enam
                  bulan terakhir.
                </p>
              )}
            </section>

            <section className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
              <div className="rounded-3xl border border-border bg-surface p-5">
                <h2 className="font-serif text-2xl">Review terbaru</h2>
                <div className="mt-4 space-y-4">
                  {data.recentReviews.length ? (
                    data.recentReviews.map((review) => (
                      <article
                        key={review.id}
                        className="rounded-2xl border border-border bg-page p-4"
                      >
                        <p className="text-sm font-medium text-forest">
                          {review.book.title}
                        </p>
                        <p className="mt-2 text-sm text-muted">
                          {review.content}
                        </p>
                        <p className="mt-3 text-xs uppercase tracking-wide text-muted">
                          {review.rating}/5 ·{" "}
                          {new Date(review.createdAt).toLocaleDateString(
                            "id-ID",
                          )}
                        </p>
                      </article>
                    ))
                  ) : (
                    <p className="text-sm text-muted">
                      Belum ada review yang dibuat.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-surface p-5">
                <h2 className="font-serif text-2xl">Aktivitas</h2>
                <div className="mt-4 space-y-3">
                  {data.activities.length ? (
                    data.activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="rounded-2xl border border-border bg-page p-3"
                      >
                        <p className="text-sm font-medium">{activity.title}</p>
                        <p className="mt-1 text-xs text-muted">
                          {activity.book.title}
                        </p>
                        <p className="mt-2 text-xs text-muted">
                          {new Date(activity.createdAt).toLocaleDateString(
                            "id-ID",
                          )}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted">Belum ada aktivitas.</p>
                  )}
                </div>
              </div>
            </section>

            <section className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl">Daftar bacaan</h2>
                  <label className="text-sm font-medium">
                    <span className="sr-only">Filter daftar bacaan</span>
                    <select
                      className="ui-focus-ring min-h-10 rounded-xl border border-border bg-page px-3"
                      onChange={(event) =>
                        setReadingFilter(
                          event.target.value as ReadingStatus | "ALL",
                        )
                      }
                      value={readingFilter}
                    >
                      <option value="ALL">Semua status</option>
                      <option value="WANT_TO_READ">Ingin dibaca</option>
                      <option value="CURRENTLY_READING">Sedang dibaca</option>
                      <option value="READ">Sudah dibaca</option>
                    </select>
                  </label>
                </div>
                {collectionError ? (
                  <p className="mt-3 text-sm text-danger" role="alert">
                    {collectionError}
                  </p>
                ) : null}
                {readingList.filter(
                  (entry) =>
                    readingFilter === "ALL" || entry.status === readingFilter,
                ).length ? (
                  <ul className="mt-4 space-y-3">
                    {readingList
                      .filter(
                        (entry) =>
                          readingFilter === "ALL" ||
                          entry.status === readingFilter,
                      )
                      .map((entry) => (
                        <li
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-page p-4"
                          key={entry.id}
                        >
                          <div>
                            <Link
                              className="font-medium text-forest hover:underline"
                              href={`/books/${encodeURIComponent(entry.book.slug)}`}
                            >
                              {entry.book.title}
                            </Link>
                            <p className="mt-1 text-xs text-muted">
                              {entry.book.authors.join(", ") ||
                                "Penulis tidak tersedia"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <label
                              className="sr-only"
                              htmlFor={`status-${entry.id}`}
                            >
                              Status membaca untuk {entry.book.title}
                            </label>
                            <select
                              className="ui-focus-ring min-h-10 rounded-xl border border-border bg-surface px-2 text-sm"
                              id={`status-${entry.id}`}
                              onChange={(event) =>
                                changeReadingStatus(
                                  entry,
                                  event.target.value as ReadingStatus,
                                )
                              }
                              value={entry.status}
                            >
                              <option value="WANT_TO_READ">Ingin dibaca</option>
                              <option value="CURRENTLY_READING">
                                Sedang dibaca
                              </option>
                              <option value="READ">Sudah dibaca</option>
                            </select>
                            <Button
                              className="px-3 py-2 text-xs"
                              onClick={() => removeReadingEntry(entry)}
                              type="button"
                              variant="ghost"
                            >
                              Hapus
                            </Button>
                          </div>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted">
                    {readingList.length
                      ? "Tidak ada buku dengan status ini."
                      : "Belum ada buku di daftar bacaan. Tambahkan buku dari halaman detailnya."}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-border bg-surface p-5">
                <h2 className="font-serif text-2xl">Buku favorit</h2>
                {favorites.length ? (
                  <ul className="mt-4 space-y-3">
                    {favorites.map((favorite) => (
                      <li
                        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-page p-4"
                        key={favorite.id}
                      >
                        <Link
                          className="font-medium text-forest hover:underline"
                          href={`/books/${encodeURIComponent(favorite.book.slug)}`}
                        >
                          {favorite.book.title}
                        </Link>
                        <Button
                          className="px-3 py-2 text-xs"
                          onClick={() => removeFavorite(favorite)}
                          type="button"
                          variant="ghost"
                        >
                          Hapus
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted">
                    Belum ada buku favorit. Simpan buku dari halaman detailnya.
                  </p>
                )}
              </div>
            </section>
          </>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );
}
