import { afterEach, describe, expect, test } from "bun:test";
import { apiClient, apiRequest } from "./api";

const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_URL;
  } else {
    process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
  }
});

describe("web API client", () => {
  test("calls the configured API without sending ambient credentials", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("http://localhost:4000/api/v1/health");
      expect(init.credentials).toBe("omit");
      return Response.json({ status: "ok" });
    };

    expect(await apiClient.health()).toEqual({ status: "ok" });
  });

  test("supports same-origin API proxy paths", async () => {
    process.env.NEXT_PUBLIC_API_URL = "/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("/api/v1/health");
      expect(init.credentials).toBe("omit");
      return Response.json({ status: "ok" });
    };

    expect(await apiClient.health()).toEqual({ status: "ok" });
  });

  test("loads public homepage data without ambient credentials", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("http://localhost:4000/api/v1/homepage");
      expect(init.credentials).toBe("omit");
      return Response.json({
        featuredBook: null,
        popularBooks: [],
        highestRatedBooks: [],
        recentlyAddedBooks: [],
        recommendedBooks: [],
        categories: [],
        genres: [],
        recentReviews: [],
        stats: { books: 0, readers: 0, reviews: 0 },
      });
    };

    await expect(apiClient.homepage()).resolves.toMatchObject({
      featuredBook: null,
      stats: { books: 0 },
    });
  });

  test("loads a public reader profile without ambient credentials", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe(
        "http://localhost:4000/api/v1/users/reader-1?page=2",
      );
      expect(init.credentials).toBe("omit");
      return Response.json({
        profile: { id: "reader-1", name: "Ayu Pembaca" },
        reviews: [],
        pagination: { page: 2, pageSize: 20, total: 0, totalPages: 0 },
      });
    };

    await expect(
      apiClient.publicProfile("reader-1", new URLSearchParams("page=2")),
    ).resolves.toMatchObject({
      profile: { name: "Ayu Pembaca" },
      pagination: { page: 2 },
    });
  });

  test("loads and updates the authenticated reader profile through the private route", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    const calls = [];
    globalThis.fetch = async (input, init) => {
      calls.push({
        url: String(input),
        method: init.method,
        credentials: init.credentials,
      });
      return Response.json({
        id: "reader-1",
        email: "reader@example.invalid",
        name: "Ayu",
        image: null,
        bio: null,
        joinedAt: "2026-02-01T00:00:00.000Z",
      });
    };

    await apiClient.currentUserProfile();
    await apiClient.updateCurrentUserProfile({ name: "Ayu Baru" });

    expect(calls).toEqual([
      {
        url: "http://localhost:4000/api/v1/me",
        method: undefined,
        credentials: "include",
      },
      {
        url: "http://localhost:4000/api/v1/me",
        method: "PATCH",
        credentials: "include",
      },
    ]);
  });

  test("sends catalog filters as query parameters without ambient credentials", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe(
        "http://localhost:4000/api/v1/books?search=Laut&category=fiksi&minRating=4&page=2",
      );
      expect(init.credentials).toBe("omit");
      return Response.json({
        items: [],
        categories: [],
        genres: [],
        pagination: { page: 2, pageSize: 20, total: 0, totalPages: 0 },
      });
    };

    await expect(
      apiClient.catalog(
        new URLSearchParams("search=Laut&category=fiksi&minRating=4&page=2"),
      ),
    ).resolves.toMatchObject({ pagination: { page: 2, total: 0 } });
  });

  test("encodes book slugs and forwards review pagination", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe(
        "http://localhost:4000/api/v1/books/laut-bercerita?sort=rating&page=2",
      );
      expect(init.credentials).toBe("omit");
      return Response.json({
        book: {
          id: "book-1",
          slug: "laut-bercerita",
          title: "Laut Bercerita",
        },
        reviews: [],
        relatedBooks: [],
        pagination: { page: 2, pageSize: 20, total: 0, totalPages: 0 },
      });
    };

    await expect(
      apiClient.bookDetail(
        "laut-bercerita",
        new URLSearchParams("sort=rating&page=2"),
      ),
    ).resolves.toMatchObject({
      book: { slug: "laut-bercerita" },
      pagination: { page: 2 },
    });
  });

  test("uses authenticated review like status and idempotent mutations", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    const calls = [];
    globalThis.fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return Response.json(
        init.method === undefined
          ? { reviewIds: ["review-1"] }
          : init.method === "DELETE"
            ? { liked: false }
            : { liked: true },
      );
    };

    await expect(
      apiClient.reviewLikeStatuses(["review-1", "review-2"]),
    ).resolves.toEqual({ reviewIds: ["review-1"] });
    await apiClient.likeReview("review-1");
    await apiClient.unlikeReview("review-1");

    expect(calls.map(({ url }) => url)).toEqual([
      "http://localhost:4000/api/v1/reviews/likes/me?reviewIds=review-1%2Creview-2",
      "http://localhost:4000/api/v1/reviews/review-1/likes",
      "http://localhost:4000/api/v1/reviews/review-1/likes",
    ]);
    expect(calls.map(({ init }) => [init.method, init.credentials])).toEqual([
      [undefined, "include"],
      ["PUT", "include"],
      ["DELETE", "include"],
    ]);
  });

  test("keeps reading-list and favorite requests authenticated", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    const calls = [];
    globalThis.fetch = async (input, init) => {
      calls.push({
        url: String(input),
        method: init.method,
        credentials: init.credentials,
      });
      return Response.json(init.method === "DELETE" ? { success: true } : []);
    };

    await apiClient.readingList("READ");
    await apiClient.addReadingListEntry({
      bookId: "book-1",
      status: "WANT_TO_READ",
    });
    await apiClient.updateReadingListEntry("entry-1", { status: "READ" });
    await apiClient.removeReadingListEntry("entry-1");
    await apiClient.favorites();
    await apiClient.addFavorite("book-1");
    await apiClient.removeFavorite("book-1");

    expect(
      calls.map(({ url, method, credentials }) => [url, method, credentials]),
    ).toEqual([
      [
        "http://localhost:4000/api/v1/reading-list?status=READ",
        undefined,
        "include",
      ],
      ["http://localhost:4000/api/v1/reading-list", "POST", "include"],
      ["http://localhost:4000/api/v1/reading-list/entry-1", "PATCH", "include"],
      [
        "http://localhost:4000/api/v1/reading-list/entry-1",
        "DELETE",
        "include",
      ],
      ["http://localhost:4000/api/v1/favorites", undefined, "include"],
      ["http://localhost:4000/api/v1/favorites/book-1", "PUT", "include"],
      ["http://localhost:4000/api/v1/favorites/book-1", "DELETE", "include"],
    ]);
  });

  test("changes the account password with an authenticated PATCH request", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("http://localhost:4000/api/v1/auth/password");
      expect(init.method).toBe("PATCH");
      expect(init.credentials).toBe("include");
      expect(JSON.parse(init.body)).toEqual({
        currentPassword: "current-password",
        newPassword: "a-new-secure-password",
      });
      return Response.json({ success: true });
    };

    await expect(
      apiClient.auth.changePassword({
        currentPassword: "current-password",
        newPassword: "a-new-secure-password",
      }),
    ).resolves.toEqual({ success: true });
  });

  test("keeps Google Books search public and import authenticated", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    const calls = [];
    globalThis.fetch = async (input, init) => {
      calls.push({
        url: String(input),
        method: init.method,
        credentials: init.credentials,
        body: init.body,
      });
      return Response.json(
        init.method === "POST"
          ? {
              id: "book-1",
              title: "Book",
              slug: "book",
              isbn: null,
              googleBooksVolumeId: "volume-1",
              imported: true,
            }
          : [],
      );
    };

    await apiClient.googleBooksSearch("Book & Author");
    await apiClient.importGoogleBook("volume-1");

    expect(calls).toEqual([
      {
        url: "http://localhost:4000/api/v1/google-books/search?q=Book+%26+Author&page=1&pageSize=20",
        method: undefined,
        credentials: "omit",
        body: undefined,
      },
      {
        url: "http://localhost:4000/api/v1/google-books/import",
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ volumeId: "volume-1" }),
      },
    ]);
  });

  test("searches Open Library publicly and imports works with authentication", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    const calls = [];
    globalThis.fetch = async (input, init) => {
      calls.push({
        url: String(input),
        method: init.method,
        credentials: init.credentials,
        body: init.body,
      });
      return Response.json(
        init.method === "POST"
          ? {
              id: "book-1",
              title: "Book",
              slug: "book",
              isbn: null,
              openLibraryWorkId: "OL123W",
              imported: true,
            }
          : [],
      );
    };

    await apiClient.openLibrarySearch("Book & Author");
    await apiClient.importOpenLibraryBook("OL123W");

    expect(calls).toEqual([
      {
        url: "http://localhost:4000/api/v1/open-library/search?q=Book+%26+Author&page=1&pageSize=20",
        method: undefined,
        credentials: "omit",
        body: undefined,
      },
      {
        url: "http://localhost:4000/api/v1/open-library/import",
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ workId: "OL123W" }),
      },
    ]);
  });

  test("includes browser cookies only for explicit authentication requests", async () => {
    process.env.NEXT_PUBLIC_API_URL = "http://localhost:4000/api/v1";
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("http://localhost:4000/api/v1/auth/login");
      expect(init.credentials).toBe("include");
      expect(init.method).toBe("POST");
      expect(JSON.parse(init.body)).toEqual({
        email: "reader@example.invalid",
        password: "a-secure-password",
      });
      return Response.json({
        user: { id: "reader-1", email: "reader@example.invalid", role: "USER" },
      });
    };

    await expect(
      apiClient.auth.login({
        email: "reader@example.invalid",
        password: "a-secure-password",
      }),
    ).resolves.toMatchObject({ user: { id: "reader-1" } });
  });

  test("surfaces API errors without hiding the status or error code", async () => {
    globalThis.fetch = async () =>
      Response.json(
        { error: { code: "VALIDATION_FAILED", message: "Invalid request." } },
        { status: 400 },
      );

    await expect(apiRequest("health")).rejects.toMatchObject({
      name: "ApiClientError",
      status: 400,
      code: "VALIDATION_FAILED",
      message: "Invalid request.",
    });
  });

  test("does not allow request paths to escape the configured API base URL", async () => {
    await expect(apiRequest("../health")).rejects.toThrow(
      "API request path must remain under the configured API base URL.",
    );
  });
});
