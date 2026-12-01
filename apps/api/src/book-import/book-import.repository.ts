import type { PrismaClient } from "@bookrate/database";
import type { ExternalBookMetadata } from "@bookrate/types";
import { createHash } from "node:crypto";

export interface ImportedBookRecord {
  id: string;
  title: string;
  slug: string;
  isbn: string | null;
  googleBooksVolumeId: string | null;
  openLibraryWorkId: string | null;
  imported: boolean;
}

const importedBookSelect = {
  id: true,
  title: true,
  slug: true,
  isbn: true,
  googleBooksVolumeId: true,
  openLibraryWorkId: true,
} as const;

export async function createImportedBookRecord(
  database: PrismaClient,
  metadata: ExternalBookMetadata,
  slug: string,
  sourceId: { googleBooksVolumeId: string } | { openLibraryWorkId: string },
): Promise<ImportedBookRecord> {
  return database.$transaction(async (transaction) => {
    const authorIds: string[] = [];
    for (const name of metadata.authors) {
      const existing = await transaction.author.findFirst({
        where: { name: { equals: name, mode: "insensitive" } },
        select: { id: true },
      });
      const author =
        existing ??
        (await transaction.author.create({
          data: { name },
          select: { id: true },
        }));
      authorIds.push(author.id);
    }

    let publisherId: string | undefined;
    if (metadata.publisher) {
      const existing = await transaction.publisher.findFirst({
        where: { name: { equals: metadata.publisher, mode: "insensitive" } },
        select: { id: true },
      });
      const publisher =
        existing ??
        (await transaction.publisher.create({
          data: { name: metadata.publisher },
          select: { id: true },
        }));
      publisherId = publisher.id;
    }

    const book = await transaction.book.create({
      data: {
        title: metadata.title,
        slug,
        description: metadata.description,
        isbn: metadata.isbn,
        publishedYear: metadata.publishedYear,
        pageCount: metadata.pageCount,
        language: metadata.language,
        coverImage: metadata.coverImage,
        ...sourceId,
        ...(publisherId ? { publisher: { connect: { id: publisherId } } } : {}),
        authors: { connect: authorIds.map((id) => ({ id })) },
      },
      select: importedBookSelect,
    });
    return { ...book, imported: true };
  });
}

export function toImportedBookRecord(book: {
  id: string;
  title: string;
  slug: string;
  isbn: string | null;
  googleBooksVolumeId: string | null;
  openLibraryWorkId: string | null;
}): ImportedBookRecord {
  return { ...book, imported: false };
}

export function createImportedBookSlug(title: string, externalId: string) {
  const titleSlug =
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 100) || "book";
  const externalHash = createHash("sha256")
    .update(externalId)
    .digest("hex")
    .slice(0, 12);
  return `${titleSlug}-${externalHash}`;
}
