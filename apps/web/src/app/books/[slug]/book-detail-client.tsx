"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "next/link";
import type {
  BookDetailData,
  ReadingStatus,
  UserReadingListEntry,
} from "@bookrate/types";
import { ApiClientError, apiClient, type AuthUser } from "../../../lib/api";
import { Button, Feedback, Rating, SiteFooter, SiteHeader } from "@bookrate/ui";

interface ReviewFilters {
  sort: string;
  direction: string;
}

function readFilters(query: string): ReviewFilters {
  const params = new URLSearchParams(query);
  return {
    sort: params.get("sort") ?? "newest",
    direction: params.get("direction") ?? "desc",
  };
}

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

function reviewPageHref(query: string, page: number) {
  const params = toReviewQuery(query);
  params.set("page", String(page));
  return `?${params.toString()}#reviews`;
}

function BookCover({
  title,
  authors,
  coverImage,
  large = false,
}: {
  title: string;
  authors: string[];
  coverImage: string | null;
  large?: boolean;
}) {
  if (coverImage) {
    return (
      <Image
        alt={`Sampul buku ${title}`}
        className={`aspect-[3/4] w-full rounded-2xl object-cover shadow-lg ${large ? "max-w-[320px]" : ""}`}
        height={480}
        src={coverImage}
        unoptimized
        width={360}
      />
    );
  }

  return (
    <div
      aria-label={`Sampul buku ${title}`}
      className={`flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-forest via-emerald-900 to-teal-700 p-5 text-white shadow-lg ${large ? "max-w-[320px] p-7" : ""}`}
      role="img"
    >
      <span className="text-[9px] font-semibold tracking-[0.24em] text-white/85">
        BOOKRATE EDITION
      </span>
      <span
        className={`line-clamp-5 font-serif font-bold leading-tight ${large ? "text-3xl sm:text-4xl" : "text-lg"}`}
      >
        {title}
      </span>
      <span className="line-clamp-2 text-xs font-medium tracking-wide">
        {authors.join(", ") || "Penulis tidak tersedia"}
      </span>
    </div>
  );
}

function languageName(language: string | null) {
  if (!language) {
    return "Tidak tersedia";
  }
  if (language.toLocaleLowerCase("id") === "id") {
    return "Bahasa Indonesia";
  }
  return language;
}

function ReviewEditor({
  bookId,
  authUser,
  ownReview,
  onChanged,
}: {
  bookId: string;
  authUser: AuthUser | null;
  ownReview: { id: string; rating: number; content: string } | null;
  onChanged: () => void;
}) {
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(
    (ownReview?.rating ?? 5) as 1 | 2 | 3 | 4 | 5,
  );
  const [content, setContent] = useState(ownReview?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (ownReview) {
        await apiClient.updateReview(ownReview.id, { rating, content });
      } else {
        await apiClient.createReview({ bookId, rating, content });
      }
      onChanged();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Ulasan gagal disimpan.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!ownReview) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.deleteReview(ownReview.id);
      onChanged();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Ulasan gagal dihapus.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!authUser) {
    return (
      <div className="mt-6 rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
        Masuk terlebih dahulu untuk memberi rating atau menulis ulasan. Belum
        punya akun? Pilih “Gabung gratis” di bagian atas halaman.
      </div>
    );
  }

  return (
    <form
      className="mt-6 rounded-2xl border border-border bg-surface p-5"
      onSubmit={handleSubmit}
    >
      <h3 className="font-serif text-xl">
        {ownReview ? "Edit ulasan Anda" : "Tulis ulasan Anda"}
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-[180px_1fr]">
        <label className="text-sm font-medium text-ink">
          Rating
          <select
            className="ui-focus-ring mt-2 min-h-10 w-full rounded-xl border border-border bg-page px-3"
            value={rating}
            onChange={(event) =>
              setRating(Number(event.target.value) as 1 | 2 | 3 | 4 | 5)
            }
          >
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} / 5
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink">
          Ulasan
          <textarea
            className="ui-focus-ring mt-2 min-h-28 w-full rounded-xl border border-border bg-page px-3 py-2 text-sm"
            maxLength={5000}
            value={content}
            onChange={(event) => setContent(event.target.value)}
          />
        </label>
      </div>
      {error ? (
        <p className="mt-3 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={saving} type="submit">
          {saving
            ? "Menyimpan..."
            : ownReview
              ? "Perbarui ulasan"
              : "Publikasikan ulasan"}
        </Button>
        {ownReview ? (
          <Button
            disabled={saving}
            type="button"
            variant="secondary"
            onClick={handleDelete}
          >
            Hapus ulasan
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function ReviewLikeButton({
  reviewId,
  likeCount,
  initiallyLiked,
  onChanged,
}: {
  reviewId: string;
  likeCount: number;
  initiallyLiked: boolean;
  onChanged: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleLike() {
    setSaving(true);
    setError(null);
    try {
      if (initiallyLiked) {
        await apiClient.unlikeReview(reviewId);
      } else {
        await apiClient.likeReview(reviewId);
      }
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suka gagal diperbarui.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4">
      <Button
        aria-pressed={initiallyLiked}
        className="min-h-9 px-3 py-1.5 text-xs"
        disabled={saving}
        onClick={toggleLike}
        type="button"
        variant={initiallyLiked ? "secondary" : "ghost"}
      >
        {initiallyLiked ? "Batalkan suka" : "Sukai"} · {likeCount}
      </Button>
      {error ? (
        <p className="mt-2 text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const readingStatusLabels: Record<ReadingStatus, string> = {
  WANT_TO_READ: "Ingin dibaca",
  CURRENTLY_READING: "Sedang dibaca",
  READ: "Sudah dibaca",
};

function BookCollectionActions({
  bookId,
  authUser,
  onChanged,
}: {
  bookId: string;
  authUser: AuthUser | null;
  onChanged: () => void;
}) {
  const [readingEntry, setReadingEntry] = useState<UserReadingListEntry | null>(
    null,
  );
  const [favorite, setFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authUser) {
      return;
    }
    const controller = new AbortController();
    Promise.all([
      apiClient.readingListEntryForBook(bookId, controller.signal),
      apiClient.favoriteStatus(bookId, controller.signal),
    ])
      .then(([entry, isFavorite]) => {
        setReadingEntry(entry);
        setFavorite(isFavorite);
        setLoadedFor(`${authUser.id}:${bookId}`);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setLoadedFor(`${authUser.id}:${bookId}`);
        setError(
          err instanceof Error
            ? err.message
            : "Status buku Anda tidak dapat dimuat.",
        );
      });
    return () => controller.abort();
  }, [authUser, bookId]);

  async function addReadingEntry() {
    setSaving(true);
    setError(null);
    try {
      const entry = await apiClient.addReadingListEntry({
        bookId,
        status: "WANT_TO_READ",
      });
      setReadingEntry(entry);
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Daftar bacaan gagal diperbarui.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateReadingStatus(status: ReadingStatus) {
    if (!readingEntry) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const entry = await apiClient.updateReadingListEntry(readingEntry.id, {
        status,
      });
      setReadingEntry(entry);
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Status bacaan gagal diperbarui.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeReadingEntry() {
    if (!readingEntry) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiClient.removeReadingListEntry(readingEntry.id);
      setReadingEntry(null);
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Buku gagal dihapus dari daftar.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleFavorite() {
    setSaving(true);
    setError(null);
    try {
      if (favorite) {
        await apiClient.removeFavorite(bookId);
        setFavorite(false);
      } else {
        await apiClient.addFavorite(bookId);
        setFavorite(true);
      }
      onChanged();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Favorit gagal diperbarui.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!authUser) {
    return (
      <p className="mt-6 rounded-2xl border border-border bg-surface p-4 text-sm text-muted">
        Masuk untuk mengelola daftar bacaan dan favorit.
      </p>
    );
  }

  if (loadedFor !== `${authUser.id}:${bookId}`) {
    return (
      <p className="mt-6 text-sm text-muted">
        Memuat status daftar bacaan dan favorit...
      </p>
    );
  }

  return (
    <section
      aria-label="Daftar bacaan dan favorit"
      className="mt-6 flex flex-wrap items-end gap-3"
    >
      {readingEntry ? (
        <>
          <label className="flex flex-col gap-1 text-xs font-medium text-ink">
            Status membaca
            <select
              className="ui-focus-ring min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
              disabled={saving}
              onChange={(event) =>
                updateReadingStatus(event.target.value as ReadingStatus)
              }
              value={readingEntry.status}
            >
              {Object.entries(readingStatusLabels).map(([status, label]) => (
                <option key={status} value={status}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button
            disabled={saving}
            onClick={removeReadingEntry}
            type="button"
            variant="ghost"
          >
            Hapus dari daftar bacaan
          </Button>
        </>
      ) : (
        <Button
          disabled={saving}
          onClick={addReadingEntry}
          type="button"
          variant="secondary"
        >
          Tambahkan ke daftar bacaan
        </Button>
      )}
      <Button
        disabled={saving}
        onClick={toggleFavorite}
        type="button"
        variant={favorite ? "secondary" : "ghost"}
      >
        {favorite ? "Hapus dari favorit" : "Simpan sebagai favorit"}
      </Button>
      {error ? (
        <p className="basis-full text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function BookDetailView({
  data,
  initialQuery,
  authUser,
  ownReview,
  likedReviewIds,
  likeStatusError,
  onReviewChanged,
}: {
  data: BookDetailData;
  initialQuery: string;
  authUser: AuthUser | null;
  ownReview: { id: string; rating: number; content: string } | null;
  likedReviewIds: string[];
  likeStatusError: string | null;
  onReviewChanged: () => void;
}) {
  const { book, reviews, relatedBooks, pagination } = data;
  const query = toReviewQuery(initialQuery);
  const currentPage = Number(query.get("page") ?? "1");
  const totalPages = pagination.totalPages;
  const reviewPageOutOfRange =
    Boolean(pagination.total) && currentPage > totalPages;

  return (
    <>
      <section
        aria-labelledby="book-title"
        className="grid gap-8 md:grid-cols-[minmax(220px,320px)_1fr] md:gap-12"
      >
        <div className="mx-auto w-full max-w-[320px]">
          <BookCover
            authors={book.authors}
            coverImage={book.coverImage}
            large
            title={book.title}
          />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
            DETAIL BUKU
          </p>
          <h1
            className="mt-3 break-words font-serif text-4xl tracking-tight sm:text-5xl"
            id="book-title"
          >
            {book.title}
          </h1>
          <p className="mt-3 text-lg text-muted">
            {book.authors.length
              ? book.authors.join(", ")
              : "Penulis tidak tersedia"}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {book.rating !== null ? (
              <Rating value={book.rating} reviewCount={book.reviewCount} />
            ) : (
              <span className="text-sm text-muted">Belum ada rating</span>
            )}
            <a
              className="ui-focus-ring rounded-sm text-sm font-medium text-forest hover:underline"
              href="#reviews"
            >
              {book.reviewCount} ulasan
            </a>
          </div>

          <BookCollectionActions
            authUser={authUser}
            bookId={book.id}
            onChanged={onReviewChanged}
          />

          <dl className="mt-8 grid gap-x-6 gap-y-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2">
            {[
              ["Penerbit", book.publisher ?? "Tidak tersedia"],
              ["Tahun terbit", book.publishedYear ?? "Tidak tersedia"],
              ["ISBN", book.isbn ?? "Tidak tersedia"],
              [
                "Jumlah halaman",
                book.pageCount !== null
                  ? `${book.pageCount} halaman`
                  : "Tidak tersedia",
              ],
              ["Bahasa", languageName(book.language)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  {label}
                </dt>
                <dd className="mt-1 break-words text-sm font-medium text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="description-heading" className="mt-8">
            <h2
              className="font-serif text-2xl tracking-tight"
              id="description-heading"
            >
              Tentang buku
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
              {book.description ?? "Deskripsi belum tersedia."}
            </p>
          </section>

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <TaxonomyLinks
              heading="Kategori"
              items={book.categories}
              emptyText="Kategori belum tersedia."
              parameter="category"
            />
            <TaxonomyLinks
              heading="Genre"
              items={book.genres}
              emptyText="Genre belum tersedia."
              parameter="genre"
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="reviews-heading"
        className="mt-16 border-t border-border pt-10"
        id="reviews"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              className="font-serif text-3xl tracking-tight"
              id="reviews-heading"
            >
              Ulasan pembaca
            </h2>
            <p className="mt-2 text-sm text-muted">
              {pagination.total.toLocaleString("id-ID")} ulasan untuk buku ini.
            </p>
          </div>
          <form
            action={`/books/${encodeURIComponent(book.slug)}`}
            className="flex flex-wrap items-end gap-3"
            method="get"
          >
            <label className="flex flex-col gap-1 text-xs font-medium text-ink">
              Urutkan ulasan
              <select
                className="ui-focus-ring min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                defaultValue={readFilters(initialQuery).sort}
                name="sort"
              >
                <option value="newest">Terbaru</option>
                <option value="rating">Rating</option>
                <option value="likes">Paling disukai</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink">
              Arah
              <select
                className="ui-focus-ring min-h-10 rounded-xl border border-border bg-surface px-3 text-sm"
                defaultValue={readFilters(initialQuery).direction}
                name="direction"
              >
                <option value="desc">Menurun</option>
                <option value="asc">Menaik</option>
              </select>
            </label>
            <Button className="min-h-10 px-4 py-2 text-xs" type="submit">
              Urutkan
            </Button>
          </form>
        </div>

        <ReviewEditor
          authUser={authUser}
          bookId={book.id}
          onChanged={onReviewChanged}
          ownReview={ownReview}
        />

        {likeStatusError ? (
          <p className="mt-4 text-sm text-danger" role="alert">
            {likeStatusError}
          </p>
        ) : null}

        {reviews.length ? (
          <div className="mt-6 grid gap-4">
            {reviews.map((review) => (
              <article
                aria-label={`Ulasan oleh ${review.readerName}`}
                className="rounded-2xl border border-border bg-surface p-5"
                key={review.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      className="ui-focus-ring rounded-sm font-semibold text-ink hover:text-forest"
                      href={`/readers/${encodeURIComponent(review.userId)}`}
                    >
                      {review.readerName}
                    </Link>
                    <time
                      className="mt-1 block text-xs text-muted"
                      dateTime={review.createdAt}
                    >
                      {new Date(review.createdAt).toLocaleDateString("id-ID")}
                    </time>
                  </div>
                  <Rating value={review.rating} />
                </div>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted">
                  {review.content}
                </p>
                {authUser ? (
                  <ReviewLikeButton
                    initiallyLiked={likedReviewIds.includes(review.id)}
                    likeCount={review.likeCount}
                    onChanged={onReviewChanged}
                    reviewId={review.id}
                  />
                ) : (
                  <p className="mt-4 text-xs text-muted">
                    {review.likeCount} suka · Masuk untuk menyukai ulasan.
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : reviewPageOutOfRange ? (
          <div className="mt-6">
            <Feedback
              description="Pilih halaman terakhir yang masih memiliki ulasan."
              status="empty"
              title="Halaman ulasan tidak tersedia"
            />
            <div className="mt-4 text-center">
              <Link
                className="ui-focus-ring rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-dark"
                href={reviewPageHref(initialQuery, totalPages)}
              >
                Ke halaman terakhir
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <Feedback
              description="Ulasan pembaca akan muncul di sini."
              status="empty"
              title="Belum ada ulasan"
            />
          </div>
        )}

        {totalPages > 1 && !reviewPageOutOfRange ? (
          <nav
            aria-label="Navigasi halaman ulasan"
            className="mt-8 flex items-center justify-center gap-4"
          >
            {currentPage > 1 ? (
              <Link
                className="ui-focus-ring rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
                href={reviewPageHref(initialQuery, currentPage - 1)}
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
              {currentPage} / {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link
                className="ui-focus-ring rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink"
                href={reviewPageHref(initialQuery, currentPage + 1)}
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

      <section
        aria-labelledby="related-heading"
        className="mt-16 border-t border-border pt-10"
      >
        <h2 className="font-serif text-3xl tracking-tight" id="related-heading">
          Buku terkait
        </h2>
        {relatedBooks.length ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {relatedBooks.map((related) => (
              <article className="min-w-0" key={related.id}>
                <Link
                  aria-label={`Lihat detail buku ${related.title}`}
                  className="ui-focus-ring block rounded-xl"
                  href={`/books/${encodeURIComponent(related.slug)}`}
                >
                  <BookCover
                    authors={related.authors}
                    coverImage={related.coverImage}
                    title={related.title}
                  />
                </Link>
                <Link
                  className="ui-focus-ring mt-3 block truncate rounded-sm text-sm font-semibold text-ink hover:text-forest"
                  href={`/books/${encodeURIComponent(related.slug)}`}
                >
                  {related.title}
                </Link>
                <p className="mt-1 truncate text-xs text-muted">
                  {related.authors.join(", ") || "Penulis tidak tersedia"}
                </p>
                {related.rating !== null ? (
                  <div className="mt-1">
                    <Rating value={related.rating} />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <Feedback
              description="Buku terkait akan muncul setelah katalog bertambah."
              status="empty"
              title="Belum ada rekomendasi"
            />
          </div>
        )}
      </section>
    </>
  );
}

function TaxonomyLinks({
  heading,
  items,
  emptyText,
  parameter,
}: {
  heading: string;
  items: BookDetailData["book"]["categories"];
  emptyText: string;
  parameter: "category" | "genre";
}) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
        {heading}
      </h2>
      {items.length ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {items.map((item) => (
            <Link
              className="ui-focus-ring rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-forest hover:border-sage"
              href={`/books?${parameter}=${encodeURIComponent(item.slug)}`}
              key={item.slug}
            >
              {item.name}
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">{emptyText}</p>
      )}
    </div>
  );
}

export default function BookDetailClient({
  slug,
  initialQuery,
}: {
  slug: string;
  initialQuery: string;
}) {
  const [detail, setDetail] = useState<BookDetailData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [likeStatus, setLikeStatus] = useState<{
    userId: string;
    reviewIds: string[];
  } | null>(null);
  const [likeStatusError, setLikeStatusError] = useState<{
    userId: string;
    message: string;
  } | null>(null);
  const [ownReviewState, setOwnReviewState] = useState<{
    userId: string;
    review: {
      id: string;
      rating: number;
      content: string;
      updatedAt: string;
    } | null;
  } | null>(null);
  const likedReviewIds =
    authUser && likeStatus?.userId === authUser.id ? likeStatus.reviewIds : [];
  const ownReview =
    authUser && ownReviewState?.userId === authUser.id
      ? ownReviewState.review
      : null;

  useEffect(() => {
    const controller = new AbortController();
    apiClient
      .bookDetail(slug, toReviewQuery(initialQuery), controller.signal)
      .then(setDetail)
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
            : "Detail buku tidak dapat dimuat.",
        );
      });

    return () => controller.abort();
  }, [initialQuery, retryCount, slug]);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const result = await apiClient.auth.session();
        if (active) {
          setAuthUser(result.user);
        }
      } catch {
        if (active) {
          setAuthUser(null);
        }
      }
    }

    const handleAuthChange = () => void loadSession();
    void loadSession();
    window.addEventListener("bookrate:auth-change", handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener("bookrate:auth-change", handleAuthChange);
    };
  }, []);

  useEffect(() => {
    if (!authUser || !detail) {
      return;
    }
    const controller = new AbortController();
    apiClient
      .ownReview(detail.book.id, controller.signal)
      .then((review) => setOwnReviewState({ userId: authUser.id, review }))
      .catch(() => {
        if (!controller.signal.aborted) {
          setOwnReviewState({ userId: authUser.id, review: null });
        }
      });
    return () => controller.abort();
  }, [authUser, detail, retryCount]);

  useEffect(() => {
    if (!authUser || !detail || detail.reviews.length === 0) {
      return;
    }
    const controller = new AbortController();
    apiClient
      .reviewLikeStatuses(
        detail.reviews.map((review) => review.id),
        controller.signal,
      )
      .then(({ reviewIds }) => {
        setLikeStatus({ userId: authUser.id, reviewIds });
        setLikeStatusError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        if (error instanceof ApiClientError && error.status === 401) {
          setAuthUser(null);
          return;
        }
        setLikeStatusError({
          userId: authUser.id,
          message:
            error instanceof Error
              ? error.message
              : "Status suka tidak dapat dimuat.",
        });
      });
    return () => controller.abort();
  }, [authUser, detail, retryCount]);

  return (
    <div className="min-h-screen bg-page text-ink">
      <a
        className="ui-focus-ring sr-only fixed left-4 top-4 z-50 rounded-lg bg-surface px-4 py-3 text-sm font-semibold text-forest focus:not-sr-only"
        href="#konten-utama"
      >
        Lewati ke konten utama
      </a>
      <SiteHeader />
      <main
        className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 sm:px-8 sm:py-14"
        id="konten-utama"
      >
        <Link
          className="ui-focus-ring mb-8 inline-flex rounded-sm text-sm font-medium text-forest hover:underline"
          href="/books"
        >
          ← Kembali ke katalog
        </Link>
        {notFound ? (
          <Feedback
            description="Buku yang kamu cari tidak ada atau sudah dihapus."
            status="empty"
            title="Buku tidak ditemukan"
          />
        ) : loadError ? (
          <div>
            <Feedback
              description={loadError}
              status="error"
              title="Detail buku tidak dapat dimuat"
            />
            <div className="mt-4 text-center">
              <Button
                onClick={() => {
                  setLoadError(null);
                  setRetryCount((count) => count + 1);
                }}
              >
                Coba lagi
              </Button>
            </div>
          </div>
        ) : detail ? (
          <BookDetailView
            authUser={authUser}
            data={detail}
            initialQuery={initialQuery}
            likedReviewIds={likedReviewIds}
            likeStatusError={
              authUser && likeStatusError?.userId === authUser.id
                ? likeStatusError.message
                : null
            }
            onReviewChanged={() => setRetryCount((count) => count + 1)}
            ownReview={ownReview}
            key={ownReview?.updatedAt ?? "new-review"}
          />
        ) : (
          <Feedback status="loading" title="Memuat detail buku..." />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
