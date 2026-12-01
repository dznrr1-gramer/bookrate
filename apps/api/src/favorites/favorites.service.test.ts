import { describe, expect, test } from "bun:test";
import { NotFoundException } from "@nestjs/common";
import { FavoritesService } from "./favorites.service";
import type { FavoritesRepository } from "./favorites.repository";

function createRepository(
  overrides: Partial<FavoritesRepository> = {},
): FavoritesRepository {
  return {
    bookExists: async () => true,
    list: async () => [],
    isFavorite: async () => false,
    add: async () => ({
      id: "favorite-1",
      createdAt: "2026-01-01T00:00:00.000Z",
      book: {
        id: "book-1",
        slug: "book-one",
        title: "Book One",
        coverImage: null,
        publishedYear: null,
        authors: [],
      },
    }),
    remove: async () => undefined,
    ...overrides,
  };
}

describe("FavoritesService", () => {
  test("supports repeatable favorite add/remove and book-specific state", async () => {
    const calls: string[] = [];
    const service = new FavoritesService(
      createRepository({
        add: async (userId, bookId) => {
          calls.push(`add:${userId}:${bookId}`);
          return {
            id: "favorite-1",
            createdAt: "2026-01-01T00:00:00.000Z",
            book: {
              id: bookId,
              slug: "book-one",
              title: "Book One",
              coverImage: null,
              publishedYear: null,
              authors: [],
            },
          };
        },
        remove: async (userId, bookId) => {
          calls.push(`remove:${userId}:${bookId}`);
        },
        isFavorite: async (userId, bookId) => {
          calls.push(`state:${userId}:${bookId}`);
          return userId === "reader-1";
        },
      }),
    );

    await service.add("reader-1", "book-1");
    await service.add("reader-1", "book-1");
    await expect(service.isFavorite("reader-1", "book-1")).resolves.toBe(true);
    await service.remove("reader-1", "book-1");
    await service.remove("reader-1", "book-1");
    expect(calls).toEqual([
      "add:reader-1:book-1",
      "add:reader-1:book-1",
      "state:reader-1:book-1",
      "remove:reader-1:book-1",
      "remove:reader-1:book-1",
    ]);
  });

  test("rejects favorite operations for books that do not exist", async () => {
    const service = new FavoritesService(
      createRepository({ bookExists: async () => false }),
    );
    await expect(service.add("reader-1", "missing")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(service.remove("reader-1", "missing")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
