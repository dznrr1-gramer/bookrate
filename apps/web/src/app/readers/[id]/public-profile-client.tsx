"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicProfileData } from "@bookrate/types";
import { ApiClientError, apiClient } from "../../../lib/api";
import { Feedback, Rating, SiteFooter, SiteHeader } from "@bookrate/ui";

function toReviewQuery(query: string) {
  const source = new URLSearchParams(query);
  const params = new URLSearchParams();
  for (const key of ["sort", "direction", "page", "pageSize"]) {
    const value = source.get(key);
    if (value !== null && value !== "") {
      params.set(key, value);
    }
  }
  return params;
}

function reviewPageHref(id: string, query: string, page: number) {
  const params = toReviewQuery(query);
  params.set("page", String(page));
  return `/readers/${encodeURIComponent(id)}?${params.toString()}#reviews`;
}

export function PublicProfileView({
  data,
  initialQuery,
}: {
  data: PublicProfileData;
  initialQuery: string;
}) {
  const { profile, reviews, pagination } = data;
  const currentPage = Number(toReviewQuery(initialQuery).get("page") ?? "1");
  const reviewPageOutOfRange =
    Boolean(pagination.total) && currentPage > pagination.totalPages;

  return (
    <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <section
        aria-labelledby="profile-name"
        className="flex flex-col gap-6 rounded-3xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8"
      >
        {profile.image ? (
          <Image
            alt={`Foto profil ${profile.name}`}
            className="size-24 rounded-full object-cover"
            height={96}
            src={profile.image}
            unoptimized
            width={96}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex size-24 shrink-0 items-center justify-center rounded-full bg-sage text-3xl font-semibold text-forest"
          >
            {profile.name.slice(0, 1).toLocaleUpperCase("id")}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
            PROFIL PEMBACA
          </p>
          <h1
            className="mt-2 break-words font-serif text-4xl tracking-tight"
            id="profile-name"
          >
            {profile.name}
          </h1>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
            {profile.bio ?? "Pembaca BookRate."}
          </p>
          <p className="mt-3 text-xs text-muted">
            Bergabung{" "}
            {new Date(profile.joinedAt).toLocaleDateString("id-ID", {
              year: "numeric",
              month: "long",
            })}
            {" · "}
            {profile.reviewCount.toLocaleString("id-ID")} ulasan publik
          </p>
        </div>
      </section>

      <section
        aria-labelledby="reviews-heading"
        className="mt-12"
        id="reviews"
      >
        <div className="mb-6">
          <h2
            className="font-serif text-3xl tracking-tight"
            id="reviews-heading"
          >
            Ulasan {profile.name}
          </h2>
          <p className="mt-2 text-sm text-muted">
            Ulasan buku yang dibagikan secara publik.
          </p>
        </div>

        {reviews.length ? (
          <div className="grid gap-4">
            {reviews.map((review) => (
              <article
                aria-label={`Ulasan ${profile.name} untuk ${review.book.title}`}
                className="rounded-2xl border border-border bg-surface p-5"
                key={review.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link
                    className="ui-focus-ring rounded-sm font-semibold text-forest hover:underline"
                    href={`/books/${encodeURIComponent(review.book.slug)}`}
                  >
                    {review.book.title}
                  </Link>
                  <Rating value={review.rating} />
                </div>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted">
                  {review.content}
                </p>
                <time
                  className="mt-4 block text-xs text-muted"
                  dateTime={review.createdAt}
                >
                  {new Date(review.createdAt).toLocaleDateString("id-ID")}
                </time>
              </article>
            ))}
          </div>
        ) : reviewPageOutOfRange ? (
          <Feedback
            description="Pilih halaman terakhir yang masih memiliki ulasan."
            status="empty"
            title="Halaman ulasan tidak tersedia"
          />
        ) : (
          <Feedback
            description="Ulasan publik pembaca ini akan muncul di sini."
            status="empty"
            title="Belum ada ulasan"
          />
        )}

        {pagination.totalPages > 1 && !reviewPageOutOfRange ? (
          <nav
            aria-label="Navigasi ulasan profil"
            className="mt-8 flex items-center justify-center gap-4"
          >
            {currentPage > 1 ? (
              <Link
                className="ui-focus-ring rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
                href={reviewPageHref(profile.id, initialQuery, currentPage - 1)}
              >
                Sebelumnya
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="rounded-full border border-border px-4 py-2 text-sm text-muted opacity-60"
              >
                Sebelumnya
              </span>
            )}
            <span aria-current="page" className="text-sm font-medium">
              {currentPage} / {pagination.totalPages}
            </span>
            {currentPage < pagination.totalPages ? (
              <Link
                className="ui-focus-ring rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
                href={reviewPageHref(profile.id, initialQuery, currentPage + 1)}
              >
                Berikutnya
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="rounded-full border border-border px-4 py-2 text-sm text-muted opacity-60"
              >
                Berikutnya
              </span>
            )}
          </nav>
        ) : null}
      </section>
    </main>
  );
}

export default function PublicProfileClient({
  id,
  initialQuery,
}: {
  id: string;
  initialQuery: string;
}) {
  const [data, setData] = useState<PublicProfileData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiClient
      .publicProfile(id, toReviewQuery(initialQuery), controller.signal)
      .then(setData)
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (error instanceof ApiClientError && error.status === 404) {
          setNotFound(true);
          return;
        }
        setLoadError(
          error instanceof Error
            ? error.message
            : "Profil publik tidak dapat dimuat.",
        );
      });

    return () => controller.abort();
  }, [id, initialQuery, retryCount]);

  return (
    <div className="min-h-screen bg-page text-ink">
      <SiteHeader />
      {data ? (
        <PublicProfileView data={data} initialQuery={initialQuery} />
      ) : (
        <main className="mx-auto min-h-[70vh] w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
          {loadError ? (
            <Feedback
              description={loadError}
              status="error"
              title="Profil tidak dapat dimuat"
            />
          ) : notFound ? (
            <Feedback
              description="Profil ini mungkin sudah tidak tersedia."
              status="empty"
              title="Profil tidak ditemukan"
            />
          ) : (
            <Feedback status="loading" title="Memuat profil pembaca..." />
          )}
          {loadError ? (
            <div className="mt-4 text-center">
              <button
                className="ui-focus-ring rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-dark"
                onClick={() => {
                  setLoadError(null);
                  setRetryCount((count) => count + 1);
                }}
                type="button"
              >
                Coba lagi
              </button>
            </div>
          ) : null}
        </main>
      )}
      <SiteFooter />
    </div>
  );
}
