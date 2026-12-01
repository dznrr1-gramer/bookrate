import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaFavoritesRepository } from "./favorites.repository";

describe("PrismaFavoritesRepository", () => {
  test("upserts on the active user-book pair and removes only that pair", async () => {
    let upsertArgs: unknown;
    let deleteArgs: unknown;
    const database = {
      favorite: {
        findMany: async () => [],
        findUnique: async () => ({ id: "favorite-1" }),
        upsert: async (args: unknown) => {
          upsertArgs = args;
          return {
            id: "favorite-1",
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            book: {
              id: "book-1",
              slug: "book-one",
              title: "Book One",
              coverImage: null,
              publishedYear: null,
              authors: [],
            },
          };
        },
        deleteMany: async (args: unknown) => {
          deleteArgs = args;
          return { count: 1 };
        },
      },
    };
    const repository = new PrismaFavoritesRepository(
      database as unknown as PrismaClient,
    );

    await repository.add("reader-1", "book-1");
    await repository.remove("reader-1", "book-1");

    expect(upsertArgs).toMatchObject({
      where: { userId_bookId: { userId: "reader-1", bookId: "book-1" } },
      create: { userId: "reader-1", bookId: "book-1" },
      update: {},
    });
    expect(deleteArgs).toEqual({
      where: { userId: "reader-1", bookId: "book-1" },
    });
  });
});
