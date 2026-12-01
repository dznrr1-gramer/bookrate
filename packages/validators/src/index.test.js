import { describe, expect, test } from "bun:test";
import {
  bookCreateSchema,
  bookUpdateSchema,
  catalogQuerySchema,
  categoryCreateSchema,
  favoriteInputSchema,
  genreCreateSchema,
  googleBooksImportSchema,
  googleBooksSearchQuerySchema,
  loginInputSchema,
  openLibraryImportSchema,
  openLibrarySearchQuerySchema,
  passwordChangeSchema,
  profileUpdateSchema,
  readingListInputSchema,
  readingListQuerySchema,
  registerInputSchema,
  reviewCreateSchema,
  reviewLikeQuerySchema,
  reviewQuerySchema,
  reviewUpdateSchema,
  readingStatusUpdateSchema,
} from "./index";

describe("authentication and profile schemas", () => {
  test("normalizes registration fields and accepts password boundaries", () => {
    expect(
      registerInputSchema.parse({
        name: "  Ayu  ",
        email: " Ayu@Example.invalid ",
        password: "a-secure-pass",
      }),
    ).toEqual({
      name: "Ayu",
      email: "ayu@example.invalid",
      password: "a-secure-pass",
    });
    expect(
      registerInputSchema.safeParse({
        name: "A",
        email: "a@example.invalid",
        password: "a".repeat(12),
      }).success,
    ).toBe(true);
    expect(
      registerInputSchema.safeParse({
        name: "A",
        email: "a@example.invalid",
        password: "short",
      }).success,
    ).toBe(false);
    expect(
      registerInputSchema.safeParse({
        name: "A",
        email: "not-an-email",
        password: "a-secure-pass",
      }).success,
    ).toBe(false);
  });

  test("allows existing shorter passwords at login but rejects empty credentials", () => {
    expect(
      loginInputSchema.safeParse({
        email: "ayu@example.invalid",
        password: "legacy",
      }).success,
    ).toBe(true);
    expect(
      loginInputSchema.safeParse({
        email: "ayu@example.invalid",
        password: "",
      }).success,
    ).toBe(false);
  });

  test("requires a different strong password when changing passwords", () => {
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "legacy-password",
        newPassword: "a-secure-password",
      }).success,
    ).toBe(true);
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "a-secure-password",
        newPassword: "a-secure-password",
      }).success,
    ).toBe(false);
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "",
        newPassword: "short",
      }).success,
    ).toBe(false);
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "legacy-password",
        newPassword: "a-secure-password",
        userId: "another-user",
      }).success,
    ).toBe(false);
  });

  test("requires a non-empty profile update and accepts only HTTP image URLs", () => {
    expect(profileUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      profileUpdateSchema.safeParse({ image: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(
      profileUpdateSchema.parse({
        image: "https://example.invalid/avatar.png",
      }),
    ).toEqual({
      image: "https://example.invalid/avatar.png",
    });
    expect(profileUpdateSchema.parse({ bio: null })).toEqual({ bio: null });
  });
});

describe("catalog and taxonomy schemas", () => {
  test("validates book metadata, normalizes ISBN, and applies collection defaults", () => {
    expect(
      bookCreateSchema.parse({
        title: "Laut Bercerita",
        slug: "laut-bercerita",
        isbn: "978-1-4028-9462-6",
        coverImage: "https://example.invalid/cover.jpg",
      }),
    ).toMatchObject({
      title: "Laut Bercerita",
      slug: "laut-bercerita",
      isbn: "9781402894626",
      authorIds: [],
      categoryIds: [],
      genreIds: [],
    });
    expect(
      bookCreateSchema.safeParse({
        title: "Book",
        slug: "book",
        isbn: "123",
      }).success,
    ).toBe(false);
    expect(
      bookCreateSchema.safeParse({
        title: "Book",
        slug: "not a slug",
        pageCount: 0,
      }).success,
    ).toBe(false);
  });

  test("requires at least one valid field for book updates", () => {
    expect(bookUpdateSchema.safeParse({}).success).toBe(false);
    expect(bookUpdateSchema.safeParse({ pageCount: 100_001 }).success).toBe(
      false,
    );
    expect(bookUpdateSchema.safeParse({ title: "Updated title" }).success).toBe(
      true,
    );
  });

  test("validates category and genre names, slugs, and descriptions", () => {
    expect(
      categoryCreateSchema.safeParse({
        name: "Fiksi",
        slug: "fiksi",
        description: "Cerita rekaan",
      }).success,
    ).toBe(true);
    expect(
      genreCreateSchema.safeParse({
        name: "Fiksi ilmiah",
        slug: "fiksi-ilmiah",
      }).success,
    ).toBe(true);
    expect(
      categoryCreateSchema.safeParse({ name: "Invalid", slug: "Upper Case" })
        .success,
    ).toBe(false);
  });

  test("coerces and bounds catalog and review pagination filters", () => {
    expect(
      catalogQuerySchema.parse({
        page: "2",
        pageSize: "50",
        minRating: "4",
        category: "fiksi",
      }),
    ).toMatchObject({
      page: 2,
      pageSize: 50,
      minRating: 4,
      sort: "newest",
      direction: "desc",
    });
    expect(catalogQuerySchema.safeParse({ minRating: "6" }).success).toBe(
      false,
    );
    expect(catalogQuerySchema.safeParse({ pageSize: "101" }).success).toBe(
      false,
    );
    expect(reviewQuerySchema.parse({ sort: "likes", page: "1" }).pageSize).toBe(
      20,
    );
    expect(reviewQuerySchema.safeParse({ sort: "popular" }).success).toBe(
      false,
    );
  });
});

describe("Google Books schemas", () => {
  test("bounds and validates external search and import inputs", () => {
    expect(googleBooksSearchQuerySchema.parse({ q: "  Book title  " })).toEqual(
      { q: "Book title", page: 1, pageSize: 20 },
    );
    expect(googleBooksSearchQuerySchema.safeParse({ q: " " }).success).toBe(
      false,
    );
    expect(
      googleBooksSearchQuerySchema.safeParse({ q: "x".repeat(121) }).success,
    ).toBe(false);
    expect(
      googleBooksSearchQuerySchema.safeParse({
        q: "Book",
        page: 0,
        pageSize: 20,
      }).success,
    ).toBe(false);
    expect(
      googleBooksSearchQuerySchema.safeParse({
        q: "Book",
        page: 1,
        pageSize: 41,
      }).success,
    ).toBe(false);
    expect(googleBooksImportSchema.parse({ volumeId: "volume-1" })).toEqual({
      volumeId: "volume-1",
    });
    expect(googleBooksImportSchema.safeParse({ volumeId: "" }).success).toBe(
      false,
    );
    expect(
      googleBooksImportSchema.safeParse({
        volumeId: "volume-1",
        key: "unexpected",
      }).success,
    ).toBe(false);
  });
});

describe("Open Library schemas", () => {
  test("bounds search inputs and accepts only Open Library work IDs", () => {
    expect(openLibrarySearchQuerySchema.parse({ q: "  Book title  " })).toEqual(
      { q: "Book title", page: 1, pageSize: 20 },
    );
    expect(
      openLibrarySearchQuerySchema.safeParse({ q: "Book", pageSize: 21 })
        .success,
    ).toBe(false);
    expect(openLibraryImportSchema.parse({ workId: "OL123W" })).toEqual({
      workId: "OL123W",
    });
    expect(
      openLibraryImportSchema.safeParse({ workId: "not-a-work" }).success,
    ).toBe(false);
  });
});

describe("reading and review schemas", () => {
  test("restricts review ratings to whole stars from one through five", () => {
    for (const rating of [1, 5]) {
      expect(
        reviewCreateSchema.safeParse({
          bookId: "book-1",
          rating,
          content: "A thoughtful read.",
        }).success,
      ).toBe(true);
    }

    for (const rating of [0, 6, 2.5]) {
      expect(
        reviewCreateSchema.safeParse({
          bookId: "book-1",
          rating,
          content: "A thoughtful read.",
        }).success,
      ).toBe(false);
    }

    expect(
      reviewCreateSchema.safeParse({
        bookId: "book-1",
        rating: 5,
        content: "   ",
      }).success,
    ).toBe(true);
    expect(
      reviewCreateSchema.safeParse({
        bookId: "book-1",
        rating: 5,
      }).success,
    ).toBe(true);
    expect(reviewUpdateSchema.safeParse({}).success).toBe(false);
  });

  test("validates a bounded, unique list of review IDs for like status", () => {
    expect(
      reviewLikeQuerySchema.parse({ reviewIds: "review-1,review-2" }),
    ).toEqual({ reviewIds: ["review-1", "review-2"] });
    expect(
      reviewLikeQuerySchema.safeParse({
        reviewIds: "review-1,review-1",
      }).success,
    ).toBe(false);
    expect(
      reviewLikeQuerySchema.safeParse({ reviewIds: "review-1," }).success,
    ).toBe(false);
    expect(
      reviewLikeQuerySchema.safeParse({
        reviewIds: Array.from(
          { length: 101 },
          (_, index) => `review-${index}`,
        ).join(","),
      }).success,
    ).toBe(false);
  });

  test("accepts only supported reading statuses and favorite inputs", () => {
    for (const status of ["WANT_TO_READ", "CURRENTLY_READING", "READ"]) {
      expect(
        readingListInputSchema.safeParse({ bookId: "book-1", status }).success,
      ).toBe(true);
    }
    expect(
      readingListInputSchema.safeParse({
        bookId: "book-1",
        status: "GUEST",
      }).success,
    ).toBe(false);
    expect(favoriteInputSchema.safeParse({ bookId: "book-1" }).success).toBe(
      true,
    );
    expect(favoriteInputSchema.safeParse({ bookId: "" }).success).toBe(false);
    expect(readingListQuerySchema.parse({ status: "READ" })).toEqual({
      status: "READ",
    });
    expect(readingListQuerySchema.safeParse({ status: "DONE" }).success).toBe(
      false,
    );
    expect(
      readingStatusUpdateSchema.safeParse({ status: "CURRENTLY_READING" })
        .success,
    ).toBe(true);
  });
});
