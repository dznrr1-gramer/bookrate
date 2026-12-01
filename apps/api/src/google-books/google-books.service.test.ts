import { describe, expect, test } from "bun:test";
import { Prisma } from "@bookrate/database";
import type { GoogleBookSearchResult } from "@bookrate/types";
import type {
  GoogleBooksRepository,
  ImportedBookRecord,
} from "./google-books.repository";
import { GoogleBooksService } from "./google-books.service";
import type { GoogleBooksProvider } from "./google-books.tokens";

const volume: GoogleBookSearchResult = {
  volumeId: "volume-1",
  title: "A Book",
  authors: ["An Author"],
  description: "Provider description",
  isbn: "9781234567890",
  publishedYear: 2020,
  pageCount: 250,
  language: "en",
  coverImage: "https://books.example/cover.jpg",
  publisher: "A Publisher",
};

const localBook: ImportedBookRecord = {
  id: "local-1",
  title: "Local Editorial Title",
  slug: "local-editorial-title",
  isbn: volume.isbn,
  googleBooksVolumeId: null,
  openLibraryWorkId: null,
  imported: false,
};

function createService(
  options: {
    provider?: Partial<GoogleBooksProvider>;
    repository?: Partial<GoogleBooksRepository>;
  } = {},
) {
  const provider: GoogleBooksProvider = {
    search: async (_query, page, pageSize) => ({
      items: [volume],
      pagination: { page, pageSize, total: 1, hasNextPage: false },
    }),
    getVolume: async () => volume,
    ...options.provider,
  };
  const repository: GoogleBooksRepository = {
    findByVolumeId: async () => null,
    findByIsbn: async () => null,
    createImportedBook: async (_book, slug) => ({
      ...localBook,
      id: "imported-1",
      title: volume.title,
      slug,
      googleBooksVolumeId: volume.volumeId,
      imported: true,
    }),
    ...options.repository,
  };
  return {
    service: new GoogleBooksService(provider, repository),
    provider,
    repository,
  };
}

describe("GoogleBooksService", () => {
  test("imports once and returns the local book on repeated requests", async () => {
    let imported: ImportedBookRecord | null = null;
    let createCount = 0;
    const { service } = createService({
      repository: {
        findByVolumeId: async () => imported,
        createImportedBook: async (_book, slug) => {
          createCount += 1;
          const created: ImportedBookRecord = {
            ...localBook,
            id: "imported-1",
            title: volume.title,
            slug,
            googleBooksVolumeId: volume.volumeId,
            imported: true,
          };
          imported = created;
          return created;
        },
      },
    });

    const first = await service.import(volume.volumeId);
    const second = await service.import(volume.volumeId);

    expect(first.imported).toBe(true);
    expect(second).toEqual(first);
    expect(createCount).toBe(1);
  });

  test("uses an existing ISBN match without modifying the local book", async () => {
    let createCount = 0;
    const { service } = createService({
      repository: {
        findByIsbn: async () => localBook,
        createImportedBook: async () => {
          createCount += 1;
          throw new Error("should not create");
        },
      },
    });

    await expect(service.import(volume.volumeId)).resolves.toEqual(localBook);
    expect(createCount).toBe(0);
  });

  test("recovers from a unique-key race by returning the existing local record", async () => {
    const duplicateError = new Prisma.PrismaClientKnownRequestError(
      "duplicate",
      {
        code: "P2002",
        clientVersion: "test",
      },
    );
    const { service } = createService({
      repository: {
        createImportedBook: async () => {
          throw duplicateError;
        },
        findByVolumeId: async () => ({
          ...localBook,
          googleBooksVolumeId: volume.volumeId,
        }),
      },
    });

    await expect(service.import(volume.volumeId)).resolves.toMatchObject({
      id: "local-1",
      imported: false,
    });
  });
});
