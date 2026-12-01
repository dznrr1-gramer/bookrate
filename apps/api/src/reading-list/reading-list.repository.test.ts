import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaReadingListRepository } from "./reading-list.repository";

describe("PrismaReadingListRepository", () => {
  test("filters by the active user and reading status", async () => {
    let query: unknown;
    const now = new Date("2026-03-01T00:00:00.000Z");
    const database = {
      readingList: {
        findMany: async (args: unknown) => {
          query = args;
          return [
            {
              id: "entry-1",
              status: "CURRENTLY_READING",
              createdAt: now,
              updatedAt: now,
              book: {
                id: "book-1",
                slug: "book-one",
                title: "Book One",
                coverImage: null,
                publishedYear: 2020,
                authors: [{ name: "Author One" }],
              },
            },
          ];
        },
      },
    };
    const repository = new PrismaReadingListRepository(
      database as unknown as PrismaClient,
    );

    await expect(
      repository.list("reader-1", "CURRENTLY_READING"),
    ).resolves.toMatchObject([
      {
        id: "entry-1",
        status: "CURRENTLY_READING",
        book: { title: "Book One", authors: ["Author One"] },
      },
    ]);
    expect(query).toMatchObject({
      where: { userId: "reader-1", status: "CURRENTLY_READING" },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
  });
});
