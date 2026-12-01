import { Inject, Injectable } from "@nestjs/common";
import type { PrismaClient } from "@bookrate/database";
import type { GoogleBookSearchResult } from "@bookrate/types";
import { PRISMA_CLIENT } from "../auth/auth.tokens";
import {
  createImportedBookRecord,
  toImportedBookRecord,
  type ImportedBookRecord,
} from "../book-import/book-import.repository";

export const GOOGLE_BOOKS_REPOSITORY = Symbol("GOOGLE_BOOKS_REPOSITORY");

export interface GoogleBooksRepository {
  findByVolumeId(volumeId: string): Promise<ImportedBookRecord | null>;
  findByIsbn(isbn: string): Promise<ImportedBookRecord | null>;
  createImportedBook(
    volume: GoogleBookSearchResult,
    slug: string,
  ): Promise<ImportedBookRecord>;
}

const importedBookSelect = {
  id: true,
  title: true,
  slug: true,
  isbn: true,
  googleBooksVolumeId: true,
  openLibraryWorkId: true,
} as const;

export type { ImportedBookRecord };

@Injectable()
export class PrismaGoogleBooksRepository implements GoogleBooksRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async findByVolumeId(volumeId: string) {
    const book = await this.database.book.findUnique({
      where: { googleBooksVolumeId: volumeId },
      select: importedBookSelect,
    });
    return book ? toImportedBookRecord(book) : null;
  }

  async findByIsbn(isbn: string) {
    const book = await this.database.book.findUnique({
      where: { isbn },
      select: importedBookSelect,
    });
    return book ? toImportedBookRecord(book) : null;
  }

  async createImportedBook(volume: GoogleBookSearchResult, slug: string) {
    const { volumeId, ...metadata } = volume;
    return createImportedBookRecord(this.database, metadata, slug, {
      googleBooksVolumeId: volumeId,
    });
  }
}
