import { Inject, Injectable } from "@nestjs/common";
import type { PrismaClient } from "@bookrate/database";
import type { OpenLibrarySearchResult } from "@bookrate/types";
import { PRISMA_CLIENT } from "../auth/auth.tokens";
import {
  createImportedBookRecord,
  toImportedBookRecord,
  type ImportedBookRecord,
} from "../book-import/book-import.repository";

export type { ImportedBookRecord };

export interface OpenLibraryRepository {
  findByWorkId(workId: string): Promise<ImportedBookRecord | null>;
  findByIsbn(isbn: string): Promise<ImportedBookRecord | null>;
  createImportedBook(
    book: OpenLibrarySearchResult,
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

@Injectable()
export class PrismaOpenLibraryRepository implements OpenLibraryRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async findByWorkId(workId: string) {
    const book = await this.database.book.findUnique({
      where: { openLibraryWorkId: workId },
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

  async createImportedBook(book: OpenLibrarySearchResult, slug: string) {
    const { workId, ...metadata } = book;
    return createImportedBookRecord(this.database, metadata, slug, {
      openLibraryWorkId: workId,
    });
  }
}
