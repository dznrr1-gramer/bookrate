import {
  BadGatewayException,
  ConflictException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import type {
  ImportedOpenLibraryBook,
  OpenLibrarySearchResponse,
} from "@bookrate/types";
import {
  OPEN_LIBRARY_REPOSITORY,
  OPEN_LIBRARY_PROVIDER,
  type OpenLibraryProvider,
} from "./open-library.tokens";
import type { OpenLibraryRepository } from "./open-library.repository";
import { createImportedBookSlug } from "../book-import/book-import.repository";

@Injectable()
export class OpenLibraryService {
  constructor(
    @Inject(OPEN_LIBRARY_PROVIDER)
    private readonly provider: OpenLibraryProvider,
    @Inject(OPEN_LIBRARY_REPOSITORY)
    private readonly repository: OpenLibraryRepository,
  ) {}

  search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<OpenLibrarySearchResponse> {
    return this.provider.search(query, page, pageSize);
  }

  async import(workId: string): Promise<ImportedOpenLibraryBook> {
    const existingByWorkId = await this.repository.findByWorkId(workId);
    if (existingByWorkId) return existingByWorkId;

    const book = await this.provider.getWork(workId);
    if (book.workId !== workId) {
      throw new BadGatewayException({
        code: "OPEN_LIBRARY_INVALID_RESPONSE",
        message: "Open Library returned a different work than requested.",
      });
    }
    if (book.isbn) {
      const existingByIsbn = await this.repository.findByIsbn(book.isbn);
      if (existingByIsbn) return existingByIsbn;
    }

    try {
      return await this.repository.createImportedBook(
        book,
        createImportedBookSlug(book.title, book.workId),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const duplicate =
          (await this.repository.findByWorkId(workId)) ??
          (book.isbn ? await this.repository.findByIsbn(book.isbn) : null);
        if (duplicate) return duplicate;
        throw new ConflictException({
          code: "OPEN_LIBRARY_IMPORT_CONFLICT",
          message: "The book could not be imported because it already exists.",
        });
      }
      throw error;
    }
  }
}
