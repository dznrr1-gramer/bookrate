import {
  ConflictException,
  BadGatewayException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import type { GoogleBookSearchResponse } from "@bookrate/types";
import {
  GOOGLE_BOOKS_REPOSITORY,
  type GoogleBooksRepository,
  type ImportedBookRecord,
} from "./google-books.repository";
import { createImportedBookSlug } from "../book-import/book-import.repository";
import {
  type GoogleBooksProvider,
  GOOGLE_BOOKS_PROVIDER,
} from "./google-books.tokens";

@Injectable()
export class GoogleBooksService {
  constructor(
    @Inject(GOOGLE_BOOKS_PROVIDER)
    private readonly provider: GoogleBooksProvider,
    @Inject(GOOGLE_BOOKS_REPOSITORY)
    private readonly repository: GoogleBooksRepository,
  ) {}

  search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<GoogleBookSearchResponse> {
    return this.provider.search(query, page, pageSize);
  }

  async import(volumeId: string): Promise<ImportedBookRecord> {
    const existingByVolume = await this.repository.findByVolumeId(volumeId);
    if (existingByVolume) return existingByVolume;

    const volume = await this.provider.getVolume(volumeId);
    if (volume.volumeId !== volumeId) {
      throw new BadGatewayException({
        code: "GOOGLE_BOOKS_INVALID_RESPONSE",
        message: "Google Books returned a different volume than requested.",
      });
    }
    if (volume.isbn) {
      const existingByIsbn = await this.repository.findByIsbn(volume.isbn);
      if (existingByIsbn) return existingByIsbn;
    }

    try {
      return await this.repository.createImportedBook(
        volume,
        createImportedBookSlug(volume.title, volume.volumeId),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const duplicate =
          (await this.repository.findByVolumeId(volumeId)) ??
          (volume.isbn ? await this.repository.findByIsbn(volume.isbn) : null);
        if (duplicate) return duplicate;
        throw new ConflictException({
          code: "GOOGLE_BOOKS_IMPORT_CONFLICT",
          message: "The book could not be imported because it already exists.",
        });
      }
      throw error;
    }
  }
}
