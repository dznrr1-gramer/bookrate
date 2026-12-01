import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import type { GoogleBookSearchResult } from "@bookrate/types";
import { PrismaGoogleBooksRepository } from "./google-books.repository";

const volume: GoogleBookSearchResult = {
  volumeId: "volume-1",
  title: "Imported Book",
  authors: ["Author One"],
  description: "Description",
  isbn: "9781234567890",
  publishedYear: 2020,
  pageCount: 250,
  language: "en",
  coverImage: "https://books.example/cover.jpg",
  publisher: "Publisher One",
};

describe("PrismaGoogleBooksRepository", () => {
  test("creates the local book with provider metadata and author/publisher relations transactionally", async () => {
    let createArgs: unknown;
    let transactionCount = 0;
    const transaction = {
      author: {
        findFirst: async () => null,
        create: async () => ({ id: "author-1" }),
      },
      publisher: {
        findFirst: async () => null,
        create: async () => ({ id: "publisher-1" }),
      },
      book: {
        create: async (args: unknown) => {
          createArgs = args;
          return {
            id: "book-1",
            title: volume.title,
            slug: "imported-book-volume",
            isbn: volume.isbn,
            googleBooksVolumeId: volume.volumeId,
          };
        },
      },
    };
    const database = {
      $transaction: async (callback: (tx: typeof transaction) => unknown) => {
        transactionCount += 1;
        return callback(transaction);
      },
    };
    const repository = new PrismaGoogleBooksRepository(
      database as unknown as PrismaClient,
    );

    await expect(
      repository.createImportedBook(volume, "imported-book-volume"),
    ).resolves.toMatchObject({
      id: "book-1",
      imported: true,
    });
    expect(transactionCount).toBe(1);
    expect(createArgs).toMatchObject({
      data: {
        title: volume.title,
        slug: "imported-book-volume",
        description: volume.description,
        isbn: volume.isbn,
        publishedYear: volume.publishedYear,
        pageCount: volume.pageCount,
        language: volume.language,
        coverImage: volume.coverImage,
        googleBooksVolumeId: volume.volumeId,
        publisher: { connect: { id: "publisher-1" } },
        authors: { connect: [{ id: "author-1" }] },
      },
    });
  });
});
