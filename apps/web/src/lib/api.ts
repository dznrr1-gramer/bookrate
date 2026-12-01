import type {
  BookDetailData,
  AdminAuthorData,
  AdminBookData,
  AdminFeaturedBookData,
  AdminPublisherData,
  AdminReviewData,
  AdminSummary,
  AdminTaxonomyData,
  AdminUserData,
  CatalogData,
  HomepageData,
  GoogleBookSearchResponse,
  ImportedGoogleBook,
  OpenLibrarySearchResponse,
  ImportedOpenLibraryBook,
  PublicProfileData,
  ReadingStatus,
  UserDashboardFavorite,
  UserDashboardData,
  UserReadingListEntry,
  UserProfileData,
} from "@bookrate/types";
import type {
  LoginInput,
  PasswordChangeInput,
  AdminUserUpdateInput,
  AuthorCreateInput,
  AuthorUpdateInput,
  BookCreateInput,
  BookUpdateInput,
  CategoryCreateInput,
  CategoryUpdateInput,
  GenreCreateInput,
  GenreUpdateInput,
  HomepageFeaturedBookInput,
  ProfileUpdateInput,
  PublisherCreateInput,
  PublisherUpdateInput,
  ReadingListInput,
  ReadingStatusUpdateInput,
  RegisterInput,
  ReviewCreateInput,
  ReviewUpdateInput,
} from "@bookrate/validators";

const defaultApiBaseUrl =
  process.env.NODE_ENV === "production"
    ? "/api/v1"
    : "http://localhost:4000/api/v1";

function getApiBaseUrl() {
  const value = process.env.NEXT_PUBLIC_API_URL ?? defaultApiBaseUrl;
  const isRelative = value.startsWith("/") && !value.startsWith("//");
  if (value.startsWith("//")) {
    throw new Error("NEXT_PUBLIC_API_URL must not be a protocol-relative URL.");
  }
  const url = new URL(
    value,
    isRelative ? "https://bookrate.invalid" : undefined,
  );

  if (!isRelative && !["http:", "https:"].includes(url.protocol)) {
    throw new Error("NEXT_PUBLIC_API_URL must use HTTP or HTTPS.");
  }
  if (url.username || url.password) {
    throw new Error("NEXT_PUBLIC_API_URL must not contain credentials.");
  }
  if (url.search || url.hash) {
    throw new Error(
      "NEXT_PUBLIC_API_URL must not contain a query or fragment.",
    );
  }

  return isRelative
    ? url.pathname.replace(/\/+$/, "")
    : url.toString().replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: { credentials?: RequestCredentials } = {},
): Promise<T> {
  const normalizedPath = path.replace(/^\/+/, "");
  const baseUrl = getApiBaseUrl();
  const isRelative = baseUrl.startsWith("/");
  const base = new URL(baseUrl, "https://bookrate.invalid");
  const basePath = base.pathname.replace(/\/+$/, "");
  const url = new URL(normalizedPath, `${base.origin}${basePath}/`);

  if (
    url.origin !== base.origin ||
    (basePath &&
      url.pathname !== basePath &&
      !url.pathname.startsWith(`${basePath}/`))
  ) {
    throw new Error(
      "API request path must remain under the configured API base URL.",
    );
  }

  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const response = await fetch(
    isRelative ? `${url.pathname}${url.search}` : url,
    {
      ...init,
      headers,
      credentials: options.credentials ?? "omit",
    },
  );

  if (!response.ok) {
    let payload: { error?: { code?: string; message?: string } } | null = null;
    if (response.headers.get("content-type")?.includes("application/json")) {
      try {
        payload = (await response.json()) as {
          error?: { code?: string; message?: string };
        };
      } catch {
        throw new ApiClientError(
          "The API returned an invalid error response.",
          response.status,
        );
      }
    }
    throw new ApiClientError(
      payload?.error?.message ?? "The API request failed.",
      response.status,
      payload?.error?.code,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  health: () => apiRequest<{ status: "ok" }>("health"),
  homepage: (signal?: AbortSignal) =>
    apiRequest<HomepageData>("homepage", { signal }),
  catalog: (query: URLSearchParams, signal?: AbortSignal) =>
    apiRequest<CatalogData>(`books?${query.toString()}`, { signal }),
  bookDetail: (slug: string, query: URLSearchParams, signal?: AbortSignal) =>
    apiRequest<BookDetailData>(
      `books/${encodeURIComponent(slug)}?${query.toString()}`,
      { signal },
    ),
  publicProfile: (id: string, query: URLSearchParams, signal?: AbortSignal) =>
    apiRequest<PublicProfileData>(
      `users/${encodeURIComponent(id)}?${query.toString()}`,
      { signal },
    ),
  currentUserProfile: (signal?: AbortSignal) =>
    apiRequest<UserProfileData>("me", { signal }, { credentials: "include" }),
  updateCurrentUserProfile: (input: ProfileUpdateInput, signal?: AbortSignal) =>
    apiRequest<UserProfileData>(
      "me",
      {
        method: "PATCH",
        body: JSON.stringify(input),
        signal,
      },
      { credentials: "include" },
    ),
  userDashboard: (signal?: AbortSignal) =>
    apiRequest<UserDashboardData>(
      "users/me/dashboard",
      { signal },
      { credentials: "include" },
    ),
  readingList: (status?: ReadingStatus, signal?: AbortSignal) => {
    const query = status
      ? `?${new URLSearchParams({ status }).toString()}`
      : "";
    return apiRequest<UserReadingListEntry[]>(
      `reading-list${query}`,
      { signal },
      { credentials: "include" },
    );
  },
  readingListEntryForBook: (bookId: string, signal?: AbortSignal) =>
    apiRequest<UserReadingListEntry | null>(
      `reading-list/books/${encodeURIComponent(bookId)}`,
      { signal },
      { credentials: "include" },
    ),
  favorites: (signal?: AbortSignal) =>
    apiRequest<UserDashboardFavorite[]>(
      "favorites",
      { signal },
      { credentials: "include" },
    ),
  favoriteStatus: (bookId: string, signal?: AbortSignal) =>
    apiRequest<boolean>(
      `favorites/books/${encodeURIComponent(bookId)}`,
      { signal },
      { credentials: "include" },
    ),
  addFavorite: (bookId: string, signal?: AbortSignal) =>
    apiRequest<UserDashboardFavorite>(
      `favorites/${encodeURIComponent(bookId)}`,
      { method: "PUT", signal },
      { credentials: "include" },
    ),
  removeFavorite: (bookId: string, signal?: AbortSignal) =>
    apiRequest<{ success: true }>(
      `favorites/${encodeURIComponent(bookId)}`,
      { method: "DELETE", signal },
      { credentials: "include" },
    ),
  addReadingListEntry: (input: ReadingListInput, signal?: AbortSignal) =>
    apiRequest<UserReadingListEntry>(
      "reading-list",
      { method: "POST", body: JSON.stringify(input), signal },
      { credentials: "include" },
    ),
  updateReadingListEntry: (
    id: string,
    input: ReadingStatusUpdateInput,
    signal?: AbortSignal,
  ) =>
    apiRequest<UserReadingListEntry>(
      `reading-list/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(input), signal },
      { credentials: "include" },
    ),
  removeReadingListEntry: (id: string, signal?: AbortSignal) =>
    apiRequest<{ success: true }>(
      `reading-list/${encodeURIComponent(id)}`,
      { method: "DELETE", signal },
      { credentials: "include" },
    ),
  dashboard: (signal?: AbortSignal) =>
    apiRequest<UserDashboardData>(
      "dashboard",
      { signal },
      { credentials: "include" },
    ),
  ownReview: (bookId: string, signal?: AbortSignal) =>
    apiRequest<{
      id: string;
      userId: string;
      bookId: string;
      rating: number;
      content: string;
      createdAt: string;
      updatedAt: string;
    } | null>(
      `reviews/me?${new URLSearchParams({ bookId }).toString()}`,
      { signal },
      { credentials: "include" },
    ),
  createReview: (input: ReviewCreateInput, signal?: AbortSignal) =>
    apiRequest<{ id: string }>(
      "reviews",
      {
        method: "POST",
        body: JSON.stringify(input),
        signal,
      },
      { credentials: "include" },
    ),
  updateReview: (id: string, input: ReviewUpdateInput, signal?: AbortSignal) =>
    apiRequest<{ id: string }>(
      `reviews/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
        signal,
      },
      { credentials: "include" },
    ),
  deleteReview: (id: string, signal?: AbortSignal) =>
    apiRequest<{ success: true }>(
      `reviews/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        signal,
      },
      { credentials: "include" },
    ),
  admin: {
    summary: (signal?: AbortSignal) =>
      apiRequest<AdminSummary>(
        "admin/summary",
        { signal },
        { credentials: "include" },
      ),
    books: (signal?: AbortSignal) =>
      apiRequest<AdminBookData[]>(
        "admin/books",
        { signal },
        { credentials: "include" },
      ),
    createBook: (input: BookCreateInput) =>
      apiRequest<AdminBookData>(
        "admin/books",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    updateBook: (id: string, input: BookUpdateInput) =>
      apiRequest<AdminBookData>(
        `admin/books/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    deleteBook: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/books/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    authors: (signal?: AbortSignal) =>
      apiRequest<AdminAuthorData[]>(
        "admin/authors",
        { signal },
        { credentials: "include" },
      ),
    createAuthor: (input: AuthorCreateInput) =>
      apiRequest<AdminAuthorData>(
        "admin/authors",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    updateAuthor: (id: string, input: AuthorUpdateInput) =>
      apiRequest<AdminAuthorData>(
        `admin/authors/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    deleteAuthor: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/authors/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    publishers: (signal?: AbortSignal) =>
      apiRequest<AdminPublisherData[]>(
        "admin/publishers",
        { signal },
        { credentials: "include" },
      ),
    createPublisher: (input: PublisherCreateInput) =>
      apiRequest<AdminPublisherData>(
        "admin/publishers",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    updatePublisher: (id: string, input: PublisherUpdateInput) =>
      apiRequest<AdminPublisherData>(
        `admin/publishers/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    deletePublisher: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/publishers/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    categories: (signal?: AbortSignal) =>
      apiRequest<AdminTaxonomyData[]>(
        "admin/categories",
        { signal },
        { credentials: "include" },
      ),
    createCategory: (input: CategoryCreateInput) =>
      apiRequest<AdminTaxonomyData>(
        "admin/categories",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    updateCategory: (id: string, input: CategoryUpdateInput) =>
      apiRequest<AdminTaxonomyData>(
        `admin/categories/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    deleteCategory: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/categories/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    genres: (signal?: AbortSignal) =>
      apiRequest<AdminTaxonomyData[]>(
        "admin/genres",
        { signal },
        { credentials: "include" },
      ),
    createGenre: (input: GenreCreateInput) =>
      apiRequest<AdminTaxonomyData>(
        "admin/genres",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    updateGenre: (id: string, input: GenreUpdateInput) =>
      apiRequest<AdminTaxonomyData>(
        `admin/genres/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    deleteGenre: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/genres/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    users: (signal?: AbortSignal) =>
      apiRequest<AdminUserData[]>(
        "admin/users",
        { signal },
        { credentials: "include" },
      ),
    updateUser: (id: string, input: AdminUserUpdateInput) =>
      apiRequest<AdminUserData>(
        `admin/users/${encodeURIComponent(id)}`,
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    reviews: (signal?: AbortSignal) =>
      apiRequest<AdminReviewData[]>(
        "admin/reviews",
        { signal },
        { credentials: "include" },
      ),
    deleteModeratedReview: (id: string) =>
      apiRequest<{ success: true }>(
        `admin/reviews/${encodeURIComponent(id)}`,
        { method: "DELETE" },
        { credentials: "include" },
      ),
    featuredBook: (signal?: AbortSignal) =>
      apiRequest<AdminFeaturedBookData | null>(
        "admin/homepage/featured",
        { signal },
        { credentials: "include" },
      ),
    setFeaturedBook: (input: HomepageFeaturedBookInput) =>
      apiRequest<{ featuredBook: AdminFeaturedBookData | null }>(
        "admin/homepage/featured",
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
  },
  reviewLikeStatuses: (reviewIds: string[], signal?: AbortSignal) => {
    const query = new URLSearchParams({ reviewIds: reviewIds.join(",") });
    return apiRequest<{ reviewIds: string[] }>(
      `reviews/likes/me?${query.toString()}`,
      { signal },
      { credentials: "include" },
    );
  },
  googleBooksSearch: (
    q: string,
    page = 1,
    pageSize = 20,
    signal?: AbortSignal,
  ) =>
    apiRequest<GoogleBookSearchResponse>(
      `google-books/search?${new URLSearchParams({
        q,
        page: String(page),
        pageSize: String(pageSize),
      }).toString()}`,
      { signal },
    ),
  importGoogleBook: (volumeId: string, signal?: AbortSignal) =>
    apiRequest<ImportedGoogleBook>(
      "google-books/import",
      {
        method: "POST",
        body: JSON.stringify({ volumeId }),
        signal,
      },
      { credentials: "include" },
    ),
  openLibrarySearch: (
    q: string,
    page = 1,
    pageSize = 20,
    signal?: AbortSignal,
  ) =>
    apiRequest<OpenLibrarySearchResponse>(
      `open-library/search?${new URLSearchParams({
        q,
        page: String(page),
        pageSize: String(pageSize),
      }).toString()}`,
      { signal },
    ),
  importOpenLibraryBook: (workId: string, signal?: AbortSignal) =>
    apiRequest<ImportedOpenLibraryBook>(
      "open-library/import",
      {
        method: "POST",
        body: JSON.stringify({ workId }),
        signal,
      },
      { credentials: "include" },
    ),
  likeReview: (id: string, signal?: AbortSignal) =>
    apiRequest<{ liked: true }>(
      `reviews/${encodeURIComponent(id)}/likes`,
      { method: "PUT", signal },
      { credentials: "include" },
    ),
  unlikeReview: (id: string, signal?: AbortSignal) =>
    apiRequest<{ liked: false }>(
      `reviews/${encodeURIComponent(id)}/likes`,
      { method: "DELETE", signal },
      { credentials: "include" },
    ),
  auth: {
    register: (input: RegisterInput) =>
      apiRequest<{ user: AuthUser }>(
        "auth/register",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    login: (input: LoginInput) =>
      apiRequest<{ user: AuthUser }>(
        "auth/login",
        { method: "POST", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    changePassword: (input: PasswordChangeInput) =>
      apiRequest<{ success: true }>(
        "auth/password",
        { method: "PATCH", body: JSON.stringify(input) },
        { credentials: "include" },
      ),
    refresh: () =>
      apiRequest<{ user: AuthUser }>(
        "auth/refresh",
        { method: "POST" },
        { credentials: "include" },
      ),
    logout: () =>
      apiRequest<{ success: true }>(
        "auth/logout",
        { method: "POST" },
        { credentials: "include" },
      ),
    session: () =>
      apiRequest<{ user: AuthUser }>(
        "auth/session",
        {},
        { credentials: "include" },
      ),
  },
};

export interface AuthUser {
  id: string;
  email: string | null;
  name: string | null;
  role: "USER" | "ADMIN";
}
