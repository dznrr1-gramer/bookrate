import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import type { OpenLibrarySearchResult } from "@bookrate/types";
import { PrismaOpenLibraryRepository } from "./open-library.repository";

const book: OpenLibrarySearchResult = {
  workId: "OL123W",
  title: "Imported Book",
  authors: [],
  description: "Description",
  isbn: "9781234567890",
  publishedYear: 2020,
  pageCount: 240,
  language: "eng",
  coverImage: "https://covers.openlibrary.org/b/id/12345-M.jpg",
  publisher: null,
};

describe("PrismaOpenLibraryRepository", () => {
  test("finds imported books by Open Library work ID", async () => {
    let query: unknown;
    const repository = new PrismaOpenLibraryRepository({
      book: {
        findUnique: async (args: unknown) => {
          query = args;
          return {
            id: "book-1",
            title: book.title,
            slug: "imported-book",
            isbn: book.isbn,
            googleBooksVolumeId: null,
            openLibraryWorkId: book.workId,
          };
        },
      },
    } as unknown as PrismaClient);

    await expect(repository.findByWorkId(book.workId)).resolves.toMatchObject({
      openLibraryWorkId: book.workId,
      imported: false,
    });
    expect(query).toMatchObject({
      where: { openLibraryWorkId: book.workId },
    });
  });

  test("writes the Open Library work ID while creating imported metadata", async () => {
    let createArgs: unknown;
    const transaction = {
      author: { findFirst: async () => null, create: async () => ({ id: "" }) },
      publisher: {
        findFirst: async () => null,
        create: async () => ({ id: "" }),
      },
      book: {
        create: async (args: unknown) => {
          createArgs = args;
          return {
            id: "book-1",
            title: book.title,
            slug: "imported-book",
            isbn: book.isbn,
            googleBooksVolumeId: null,
            openLibraryWorkId: book.workId,
          };
        },
      },
    };
    const repository = new PrismaOpenLibraryRepository({
      $transaction: async (callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
    } as unknown as PrismaClient);

    await expect(
      repository.createImportedBook(book, "imported-book"),
    ).resolves.toMatchObject({
      openLibraryWorkId: book.workId,
      imported: true,
    });
    expect(createArgs).toMatchObject({
      data: {
        title: book.title,
        openLibraryWorkId: book.workId,
      },
    });
  });
});
