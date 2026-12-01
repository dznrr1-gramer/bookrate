"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type {
  AdminAuthorData,
  AdminBookData,
  AdminFeaturedBookData,
  AdminPublisherData,
  AdminReviewData,
  AdminSummary,
  AdminTaxonomyData,
  AdminUserData,
} from "@bookrate/types";
import { Button, Feedback, SiteFooter, SiteHeader } from "@bookrate/ui";
import { ApiClientError, apiClient } from "../../lib/api";

const sections = [
  "overview",
  "books",
  "authors",
  "publishers",
  "categories",
  "genres",
  "users",
  "reviews",
  "homepage",
] as const;
type AdminSection = (typeof sections)[number];

export default function AdminPage() {
  const [section, setSection] = useState<AdminSection>("overview");
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [books, setBooks] = useState<AdminBookData[]>([]);
  const [authors, setAuthors] = useState<AdminAuthorData[]>([]);
  const [publishers, setPublishers] = useState<AdminPublisherData[]>([]);
  const [categories, setCategories] = useState<AdminTaxonomyData[]>([]);
  const [genres, setGenres] = useState<AdminTaxonomyData[]>([]);
  const [users, setUsers] = useState<AdminUserData[]>([]);
  const [reviews, setReviews] = useState<AdminReviewData[]>([]);
  const [featuredBook, setFeaturedBook] =
    useState<AdminFeaturedBookData | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    const [
      nextSummary,
      nextBooks,
      nextAuthors,
      nextPublishers,
      nextCategories,
      nextGenres,
      nextUsers,
      nextReviews,
      nextFeaturedBook,
    ] = await Promise.all([
      apiClient.admin.summary(signal),
      apiClient.admin.books(signal),
      apiClient.admin.authors(signal),
      apiClient.admin.publishers(signal),
      apiClient.admin.categories(signal),
      apiClient.admin.genres(signal),
      apiClient.admin.users(signal),
      apiClient.admin.reviews(signal),
      apiClient.admin.featuredBook(signal),
    ]);
    setSummary(nextSummary);
    setBooks(nextBooks);
    setAuthors(nextAuthors);
    setPublishers(nextPublishers);
    setCategories(nextCategories);
    setGenres(nextGenres);
    setUsers(nextUsers);
    setReviews(nextReviews);
    setFeaturedBook(nextFeaturedBook);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiClient.auth
      .session()
      .then(({ user }) => {
        setCurrentUserId(user.id);
        if (user.role !== "ADMIN") {
          setAllowed(false);
          setError("Halaman ini hanya tersedia untuk Admin.");
          return;
        }
        setAllowed(true);
        return loadData(controller.signal);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setAllowed(false);
        setError(
          err instanceof ApiClientError && err.status === 401
            ? "Masuk dengan akun Admin untuk melanjutkan."
            : err instanceof Error
              ? err.message
              : "Data admin tidak dapat dimuat.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadData]);

  async function mutate(action: () => Promise<unknown>, message: string) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await loadData();
      setNotice(message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Perubahan admin gagal disimpan.",
      );
    } finally {
      setPending(false);
    }
  }

  function confirmDelete(message: string) {
    return window.confirm(message);
  }

  function submitBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutate(
      () =>
        apiClient.admin.createBook({
          title: String(form.get("title") ?? ""),
          slug: String(form.get("slug") ?? ""),
          authorIds: [],
          categoryIds: [],
          genreIds: [],
        }),
      "Buku berhasil ditambahkan.",
    );
    event.currentTarget.reset();
  }

  function submitNamed(
    event: React.FormEvent<HTMLFormElement>,
    create: (input: { name: string }) => Promise<unknown>,
    message: string,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutate(
      () => create({ name: String(form.get("name") ?? "") }),
      message,
    );
    event.currentTarget.reset();
  }

  function submitTaxonomy(
    event: React.FormEvent<HTMLFormElement>,
    create: (input: { name: string; slug: string }) => Promise<unknown>,
    message: string,
  ) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutate(
      () =>
        create({
          name: String(form.get("name") ?? ""),
          slug: String(form.get("slug") ?? ""),
        }),
      message,
    );
    event.currentTarget.reset();
  }

  const tabLabels: Record<AdminSection, string> = {
    overview: "Ringkasan",
    books: "Buku",
    authors: "Penulis",
    publishers: "Penerbit",
    categories: "Kategori",
    genres: "Genre",
    users: "Akun",
    reviews: "Moderasi review",
    homepage: "Halaman depan",
  };

  return (
    <div className="min-h-screen bg-page text-ink">
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest">
            BookRate
          </p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight">
            Panel administrasi
          </h1>
          <p className="mt-2 text-sm text-muted">
            Perubahan konten dan moderasi dicatat pada audit log.
          </p>
        </header>

        {loading ? (
          <Feedback status="loading" title="Memuat panel admin..." />
        ) : !allowed ? (
          <Feedback status="error" title={error ?? "Akses ditolak."} />
        ) : (
          <>
            <nav
              aria-label="Bagian panel admin"
              className="mb-6 flex gap-2 overflow-x-auto pb-2"
            >
              {sections.map((item) => (
                <button
                  aria-current={section === item ? "page" : undefined}
                  className={`ui-focus-ring whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium ${section === item ? "border-forest bg-forest text-white" : "border-border bg-surface text-ink"}`}
                  key={item}
                  onClick={() => setSection(item)}
                  type="button"
                >
                  {tabLabels[item]}
                </button>
              ))}
            </nav>

            {error ? (
              <p
                className="mb-4 rounded-xl border border-danger/30 bg-surface p-3 text-sm text-danger"
                role="alert"
              >
                {error}
              </p>
            ) : null}
            {notice ? (
              <p
                className="mb-4 rounded-xl border border-forest/30 bg-surface p-3 text-sm text-forest"
                role="status"
              >
                {notice}
              </p>
            ) : null}

            {section === "overview" && summary ? (
              <section
                aria-label="Ringkasan platform"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                {[
                  ["Buku", summary.books],
                  ["Pengguna", summary.users],
                  ["Akun ditangguhkan", summary.suspendedUsers],
                  ["Review", summary.reviews],
                  ["Suka review", summary.reviewLikes],
                ].map(([label, value]) => (
                  <article
                    className="rounded-2xl border border-border bg-surface p-5"
                    key={label}
                  >
                    <p className="text-sm text-muted">{label}</p>
                    <p className="mt-2 text-3xl font-semibold">{value}</p>
                  </article>
                ))}
              </section>
            ) : null}

            {section === "books" ? (
              <section className="space-y-5">
                <form
                  className="grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-[1fr_1fr_auto]"
                  onSubmit={submitBook}
                >
                  <label className="text-sm font-medium">
                    Judul
                    <input
                      className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3"
                      maxLength={240}
                      name="title"
                      required
                    />
                  </label>
                  <label className="text-sm font-medium">
                    Slug
                    <input
                      className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3"
                      maxLength={120}
                      name="slug"
                      required
                    />
                  </label>
                  <Button className="self-end" disabled={pending} type="submit">
                    Tambah buku
                  </Button>
                </form>
                <div className="grid gap-3">
                  {books.map((book) => (
                    <form
                      className="grid gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-[1fr_1fr_auto_auto]"
                      key={book.id}
                      onSubmit={(event) => {
                        event.preventDefault();
                        const form = new FormData(event.currentTarget);
                        void mutate(
                          () =>
                            apiClient.admin.updateBook(book.id, {
                              title: String(form.get("title") ?? ""),
                              slug: String(form.get("slug") ?? ""),
                            }),
                          "Buku berhasil diperbarui.",
                        );
                      }}
                    >
                      <label className="text-xs font-medium">
                        Judul
                        <input
                          className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3 text-sm"
                          defaultValue={book.title}
                          name="title"
                          required
                        />
                      </label>
                      <label className="text-xs font-medium">
                        Slug
                        <input
                          className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3 text-sm"
                          defaultValue={book.slug}
                          name="slug"
                          required
                        />
                      </label>
                      <Button
                        className="self-end"
                        disabled={pending}
                        type="submit"
                        variant="secondary"
                      >
                        Simpan
                      </Button>
                      <Button
                        className="self-end"
                        disabled={pending}
                        onClick={() => {
                          if (
                            confirmDelete(
                              `Hapus “${book.title}” beserta review, favorit, dan daftar bacaan terkait?`,
                            )
                          ) {
                            void mutate(
                              () => apiClient.admin.deleteBook(book.id),
                              "Buku dan data turunannya berhasil dihapus.",
                            );
                          }
                        }}
                        type="button"
                        variant="ghost"
                      >
                        Hapus
                      </Button>
                    </form>
                  ))}
                </div>
              </section>
            ) : null}

            {section === "authors" ? (
              <NamedCollection
                items={authors}
                label="penulis"
                onDelete={(item) => {
                  if (
                    confirmDelete(
                      `Hapus penulis ${item.name}? Buku tetap ada tanpa tautan penulis ini.`,
                    )
                  ) {
                    void mutate(
                      () => apiClient.admin.deleteAuthor(item.id),
                      "Penulis dihapus.",
                    );
                  }
                }}
                onUpdate={(item, name) =>
                  mutate(
                    () => apiClient.admin.updateAuthor(item.id, { name }),
                    "Penulis diperbarui.",
                  )
                }
                pending={pending}
                submit={(event) =>
                  submitNamed(
                    event,
                    apiClient.admin.createAuthor,
                    "Penulis ditambahkan.",
                  )
                }
              />
            ) : null}

            {section === "publishers" ? (
              <NamedCollection
                items={publishers}
                label="penerbit"
                onDelete={(item) => {
                  if (
                    confirmDelete(
                      `Hapus penerbit ${item.name}? Buku terkait akan menjadi tanpa penerbit.`,
                    )
                  ) {
                    void mutate(
                      () => apiClient.admin.deletePublisher(item.id),
                      "Penerbit dihapus.",
                    );
                  }
                }}
                onUpdate={(item, name) =>
                  mutate(
                    () => apiClient.admin.updatePublisher(item.id, { name }),
                    "Penerbit diperbarui.",
                  )
                }
                pending={pending}
                submit={(event) =>
                  submitNamed(
                    event,
                    apiClient.admin.createPublisher,
                    "Penerbit ditambahkan.",
                  )
                }
              />
            ) : null}

            {section === "categories" || section === "genres" ? (
              <TaxonomyCollection
                items={section === "categories" ? categories : genres}
                label={section === "categories" ? "kategori" : "genre"}
                onDelete={(item) => {
                  if (
                    confirmDelete(
                      `Hapus ${section === "categories" ? "kategori" : "genre"} ${item.name}?`,
                    )
                  ) {
                    void mutate(
                      () =>
                        section === "categories"
                          ? apiClient.admin.deleteCategory(item.id)
                          : apiClient.admin.deleteGenre(item.id),
                      "Taksonomi dihapus.",
                    );
                  }
                }}
                onUpdate={(item, name, slug) =>
                  mutate(
                    () =>
                      section === "categories"
                        ? apiClient.admin.updateCategory(item.id, {
                            name,
                            slug,
                          })
                        : apiClient.admin.updateGenre(item.id, { name, slug }),
                    "Taksonomi diperbarui.",
                  )
                }
                pending={pending}
                submit={(event) =>
                  submitTaxonomy(
                    event,
                    section === "categories"
                      ? apiClient.admin.createCategory
                      : apiClient.admin.createGenre,
                    "Taksonomi ditambahkan.",
                  )
                }
              />
            ) : null}

            {section === "users" ? (
              <section className="space-y-3">
                {users.map((user) => (
                  <article
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4"
                    key={user.id}
                  >
                    <div>
                      <p className="font-medium">{user.name ?? "Pembaca"}</p>
                      <p className="text-sm text-muted">
                        {user.email ?? "Email tidak tersedia"} ·{" "}
                        {user._count.reviews} review
                      </p>
                      <p className="text-xs text-muted">
                        {user.isSuspended ? "Ditangguhkan" : "Aktif"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="sr-only" htmlFor={`role-${user.id}`}>
                        Role {user.name ?? user.id}
                      </label>
                      <select
                        className="ui-focus-ring min-h-10 rounded-xl border border-border bg-page px-3 text-sm"
                        disabled={pending || user.id === currentUserId}
                        id={`role-${user.id}`}
                        onChange={(event) =>
                          void mutate(
                            () =>
                              apiClient.admin.updateUser(user.id, {
                                role: event.target.value as "USER" | "ADMIN",
                              }),
                            "Role akun diperbarui.",
                          )
                        }
                        value={user.role}
                      >
                        <option value="USER">User</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <Button
                        disabled={pending || user.id === currentUserId}
                        onClick={() => {
                          const nextSuspended = !user.isSuspended;
                          if (
                            nextSuspended &&
                            !confirmDelete(
                              `Tangguhkan akun ${user.name ?? user.id}? Sesi aktif akan dicabut.`,
                            )
                          )
                            return;
                          void mutate(
                            () =>
                              apiClient.admin.updateUser(user.id, {
                                isSuspended: nextSuspended,
                              }),
                            nextSuspended
                              ? "Akun ditangguhkan."
                              : "Akun diaktifkan.",
                          );
                        }}
                        type="button"
                        variant="secondary"
                      >
                        {user.isSuspended ? "Aktifkan" : "Tangguhkan"}
                      </Button>
                    </div>
                  </article>
                ))}
              </section>
            ) : null}

            {section === "reviews" ? (
              <section className="space-y-3">
                {reviews.map((review) => (
                  <article
                    className="rounded-2xl border border-border bg-surface p-4"
                    key={review.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Link
                          className="font-medium text-forest hover:underline"
                          href={`/books/${encodeURIComponent(review.book.slug)}`}
                        >
                          {review.book.title}
                        </Link>
                        <p className="text-xs text-muted">
                          {review.user.name ?? "Pembaca"} · {review.rating}/5 ·{" "}
                          {review._count.likes} suka
                        </p>
                      </div>
                      <Button
                        disabled={pending}
                        onClick={() => {
                          if (
                            confirmDelete("Hapus review ini secara permanen?")
                          ) {
                            void mutate(
                              () =>
                                apiClient.admin.deleteModeratedReview(
                                  review.id,
                                ),
                              "Review dihapus.",
                            );
                          }
                        }}
                        type="button"
                        variant="ghost"
                      >
                        Hapus review
                      </Button>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm text-muted">
                      {review.content}
                    </p>
                  </article>
                ))}
                {!reviews.length ? (
                  <p className="text-sm text-muted">
                    Tidak ada review untuk dimoderasi.
                  </p>
                ) : null}
              </section>
            ) : null}

            {section === "homepage" ? (
              <section className="max-w-2xl rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-serif text-2xl">Buku unggulan</h2>
                <p className="mt-2 text-sm text-muted">
                  Pilih satu buku untuk ditampilkan sebagai highlight homepage.
                  Pilihan kosong menggunakan rekomendasi populer.
                </p>
                <label
                  className="mt-4 block text-sm font-medium"
                  htmlFor="featured-book"
                >
                  Buku unggulan
                </label>
                <select
                  className="ui-focus-ring mt-1 min-h-11 w-full rounded-xl border border-border bg-page px-3"
                  id="featured-book"
                  onChange={(event) =>
                    void mutate(
                      () =>
                        apiClient.admin.setFeaturedBook({
                          bookId: event.target.value || null,
                        }),
                      "Konten buku unggulan diperbarui.",
                    )
                  }
                  value={featuredBook?.id ?? ""}
                >
                  <option value="">Gunakan pilihan populer otomatis</option>
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                </select>
              </section>
            ) : null}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

type NamedItem = { id: string; name: string; _count: { books: number } };

function NamedCollection({
  items,
  label,
  submit,
  onUpdate,
  onDelete,
  pending,
}: {
  items: NamedItem[];
  label: string;
  submit: (event: React.FormEvent<HTMLFormElement>) => void;
  onUpdate: (item: NamedItem, name: string) => Promise<unknown>;
  onDelete: (item: NamedItem) => void;
  pending: boolean;
}) {
  return (
    <section className="space-y-5">
      <form
        className="flex flex-wrap gap-3 rounded-2xl border border-border bg-surface p-5"
        onSubmit={submit}
      >
        <label className="min-w-60 flex-1 text-sm font-medium">
          Nama {label}
          <input
            className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3"
            maxLength={80}
            name="name"
            required
          />
        </label>
        <Button className="self-end" disabled={pending} type="submit">
          Tambah
        </Button>
      </form>
      {items.map((item) => (
        <form
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4"
          key={item.id}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onUpdate(item, String(form.get("name") ?? ""));
          }}
        >
          <label className="min-w-60 flex-1 text-xs font-medium">
            Nama
            <input
              className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3 text-sm"
              defaultValue={item.name}
              name="name"
              required
            />
          </label>
          <span className="pb-2 text-xs text-muted">
            {item._count.books} buku
          </span>
          <Button disabled={pending} type="submit" variant="secondary">
            Simpan
          </Button>
          <Button
            disabled={pending}
            onClick={() => onDelete(item)}
            type="button"
            variant="ghost"
          >
            Hapus
          </Button>
        </form>
      ))}
    </section>
  );
}

function TaxonomyCollection({
  items,
  label,
  submit,
  onUpdate,
  onDelete,
  pending,
}: {
  items: AdminTaxonomyData[];
  label: string;
  submit: (event: React.FormEvent<HTMLFormElement>) => void;
  onUpdate: (
    item: AdminTaxonomyData,
    name: string,
    slug: string,
  ) => Promise<unknown>;
  onDelete: (item: AdminTaxonomyData) => void;
  pending: boolean;
}) {
  return (
    <section className="space-y-5">
      <form
        className="grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2"
        onSubmit={submit}
      >
        <label className="text-sm font-medium">
          Nama {label}
          <input
            className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3"
            maxLength={80}
            name="name"
            required
          />
        </label>
        <label className="text-sm font-medium">
          Slug
          <input
            className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3"
            maxLength={120}
            name="slug"
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
          />
        </label>
        <Button
          className="sm:col-span-2 sm:justify-self-start"
          disabled={pending}
          type="submit"
        >
          Tambah {label}
        </Button>
      </form>
      {items.map((item) => (
        <form
          className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2"
          key={item.id}
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            void onUpdate(
              item,
              String(form.get("name") ?? ""),
              String(form.get("slug") ?? ""),
            );
          }}
        >
          <label className="text-xs font-medium">
            Nama
            <input
              className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3 text-sm"
              defaultValue={item.name}
              name="name"
              required
            />
          </label>
          <label className="text-xs font-medium">
            Slug
            <input
              className="ui-focus-ring mt-1 min-h-10 w-full rounded-xl border border-border bg-page px-3 text-sm"
              defaultValue={item.slug}
              name="slug"
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
            />
          </label>
          <span className="self-center text-xs text-muted">
            {item._count.books} buku
          </span>
          <div className="flex gap-2 sm:justify-self-end">
            <Button disabled={pending} type="submit" variant="secondary">
              Simpan
            </Button>
            <Button
              disabled={pending}
              onClick={() => onDelete(item)}
              type="button"
              variant="ghost"
            >
              Hapus
            </Button>
          </div>
        </form>
      ))}
    </section>
  );
}
