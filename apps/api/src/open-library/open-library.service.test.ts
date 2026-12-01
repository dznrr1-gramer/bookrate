import { describe, expect, test } from "bun:test";
import type { OpenLibrarySearchResult } from "@bookrate/types";
import type {
  ImportedBookRecord,
  OpenLibraryRepository,
} from "./open-library.repository";
import { OpenLibraryService } from "./open-library.service";
import type { OpenLibraryProvider } from "./open-library.tokens";

const book: OpenLibrarySearchResult = {
  workId: "OL123W",
  title: "A Book",
  authors: ["An Author"],
  description: "Description",
  isbn: "9781234567890",
  publishedYear: 2020,
  pageCount: 240,
  language: "eng",
  coverImage: "https://covers.openlibrary.org/b/id/12345-M.jpg",
  publisher: "A Publisher",
};

const existingBook: ImportedBookRecord = {
  id: "local-1",
  title: "A Book",
  slug: "a-book",
  isbn: book.isbn,
  googleBooksVolumeId: null,
  openLibraryWorkId: null,
  imported: false,
};

describe("OpenLibraryService", () => {
  test("imports a work once and returns the saved record on later requests", async () => {
    let saved: ImportedBookRecord | null = null;
    let createCount = 0;
    const provider: OpenLibraryProvider = {
      search: async (_query, page, pageSize) => ({
        items: [book],
        pagination: { page, pageSize, total: 1, hasNextPage: false },
      }),
      getWork: async () => book,
    };
    const repository: OpenLibraryRepository = {
      findByWorkId: async () => saved,
      findByIsbn: async () => null,
      createImportedBook: async (_book, slug) => {
        createCount += 1;
        saved = {
          ...existingBook,
          id: "imported-1",
          slug,
          openLibraryWorkId: book.workId,
          imported: true,
        };
        return saved;
      },
    };
    const service = new OpenLibraryService(provider, repository);

    const first = await service.import(book.workId);
    const second = await service.import(book.workId);

    expect(first.imported).toBe(true);
    expect(second).toEqual(first);
    expect(first.openLibraryWorkId).toBe(book.workId);
    expect(createCount).toBe(1);
  });

  test("reuses a local ISBN match without overwriting its metadata", async () => {
    let createCount = 0;
    const provider: OpenLibraryProvider = {
      search: async (_query, page, pageSize) => ({
        items: [book],
        pagination: { page, pageSize, total: 1, hasNextPage: false },
      }),
      getWork: async () => book,
    };
    const repository: OpenLibraryRepository = {
      findByWorkId: async () => null,
      findByIsbn: async () => existingBook,
      createImportedBook: async () => {
        createCount += 1;
        return existingBook;
      },
    };
    const service = new OpenLibraryService(provider, repository);

    await expect(service.import(book.workId)).resolves.toEqual(existingBook);
    expect(createCount).toBe(0);
  });
});
