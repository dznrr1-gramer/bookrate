import {
  BadGatewayException,
  GatewayTimeoutException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { z } from "zod";
import type { GoogleBookSearchResult } from "@bookrate/types";
import type { GoogleBookSearchResponse } from "@bookrate/types";

export const GOOGLE_BOOKS_API_KEY = Symbol("GOOGLE_BOOKS_API_KEY");

const volumeSchema = z
  .object({
    id: z.string().trim().min(1).max(128),
    volumeInfo: z
      .object({
        title: z.string().trim().min(1).max(1_000),
        authors: z.array(z.string().max(500)).optional(),
        description: z.string().max(100_000).optional(),
        publishedDate: z.string().max(20).optional(),
        pageCount: z.number().int().optional(),
        language: z.string().max(100).optional(),
        publisher: z.string().max(500).optional(),
        imageLinks: z
          .object({
            thumbnail: z.string().max(4_096).optional(),
            smallThumbnail: z.string().max(4_096).optional(),
          })
          .passthrough()
          .optional(),
        industryIdentifiers: z
          .array(
            z.object({
              type: z.string().max(32),
              identifier: z.string().max(32),
            }),
          )
          .optional(),
      })
      .passthrough(),
  })
  .passthrough();

const searchResponseSchema = z
  .object({
    items: z.array(volumeSchema).max(40).optional(),
    totalItems: z.number().int().nonnegative().max(1_000_000).optional(),
  })
  .passthrough();

export interface GoogleBooksProvider {
  search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<GoogleBookSearchResponse>;
  getVolume(volumeId: string): Promise<GoogleBookSearchResult>;
}

function mapVolume(
  volume: z.infer<typeof volumeSchema>,
): GoogleBookSearchResult {
  const info = volume.volumeInfo;
  const identifiers = info.industryIdentifiers ?? [];
  const rawIsbn =
    identifiers.find(({ type }) => type === "ISBN_13")?.identifier ??
    identifiers.find(({ type }) => type === "ISBN_10")?.identifier ??
    null;
  const normalizedIsbn = rawIsbn?.replace(/[\s-]/g, "") ?? null;
  const isbn =
    normalizedIsbn &&
    (/^\d{13}$/.test(normalizedIsbn) || /^\d{9}[\dX]$/i.test(normalizedIsbn))
      ? normalizedIsbn
      : null;
  const yearMatch = info.publishedDate?.match(/^(\d{4})/);
  const year = yearMatch ? Number(yearMatch[1]) : null;
  const publishedYear =
    year && year <= new Date().getFullYear() + 1 ? year : null;
  const rawCover =
    info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail ?? null;
  let coverImage: string | null = null;
  if (rawCover) {
    try {
      const coverUrl = new URL(rawCover);
      if (coverUrl.protocol === "http:" || coverUrl.protocol === "https:") {
        coverUrl.protocol = "https:";
        coverUrl.username = "";
        coverUrl.password = "";
        coverImage = coverUrl.toString();
      }
    } catch {
      coverImage = null;
    }
  }

  return {
    volumeId: volume.id,
    title: info.title.trim().slice(0, 240),
    authors: (info.authors ?? [])
      .map((author) => author.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 20),
    description: info.description?.trim().slice(0, 20_000) || null,
    isbn,
    publishedYear,
    pageCount:
      info.pageCount && info.pageCount > 0 && info.pageCount <= 100_000
        ? info.pageCount
        : null,
    language: info.language?.trim().slice(0, 35) || null,
    coverImage,
    publisher: info.publisher?.trim().slice(0, 80) || null,
  };
}

@Injectable()
export class GoogleBooksApiProvider implements GoogleBooksProvider {
  private readonly baseUrl = "https://www.googleapis.com/books/v1/volumes";

  constructor(
    @Inject(GOOGLE_BOOKS_API_KEY)
    private readonly apiKey: string | undefined,
  ) {}

  async search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<GoogleBookSearchResponse> {
    const url = new URL(this.baseUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("startIndex", String((page - 1) * pageSize));
    url.searchParams.set("maxResults", String(pageSize));
    const data = await this.request(url);
    const parsed = searchResponseSchema.safeParse(data);
    if (!parsed.success) {
      throw new BadGatewayException({
        code: "GOOGLE_BOOKS_INVALID_RESPONSE",
        message: "Google Books returned invalid search data.",
      });
    }
    const items = (parsed.data.items ?? []).map(mapVolume);
    const total = parsed.data.totalItems ?? items.length;
    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
        hasNextPage: (page - 1) * pageSize + items.length < total,
      },
    };
  }

  async getVolume(volumeId: string): Promise<GoogleBookSearchResult> {
    const url = new URL(`${this.baseUrl}/${encodeURIComponent(volumeId)}`);
    const data = await this.request(url);
    const parsed = volumeSchema.safeParse(data);
    if (!parsed.success) {
      throw new BadGatewayException({
        code: "GOOGLE_BOOKS_INVALID_RESPONSE",
        message: "Google Books returned invalid book data.",
      });
    }
    return mapVolume(parsed.data);
  }

  private async request(url: URL): Promise<unknown> {
    if (this.apiKey) {
      url.searchParams.set("key", this.apiKey);
    }

    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      ) {
        throw new GatewayTimeoutException({
          code: "GOOGLE_BOOKS_TIMEOUT",
          message: "Google Books did not respond in time.",
        });
      }
      throw new ServiceUnavailableException({
        code: "GOOGLE_BOOKS_UNAVAILABLE",
        message: "Google Books is temporarily unavailable.",
      });
    }

    if (response.status === 429) {
      throw new ServiceUnavailableException({
        code: "GOOGLE_BOOKS_RATE_LIMITED",
        message: "Google Books rate limit has been reached. Try again later.",
      });
    }
    if (response.status === 404) {
      throw new NotFoundException({
        code: "GOOGLE_BOOKS_VOLUME_NOT_FOUND",
        message: "The requested Google Books volume was not found.",
      });
    }
    if (!response.ok) {
      throw new ServiceUnavailableException({
        code: "GOOGLE_BOOKS_UNAVAILABLE",
        message: "Google Books is temporarily unavailable.",
      });
    }

    try {
      return await response.json();
    } catch {
      throw new BadGatewayException({
        code: "GOOGLE_BOOKS_INVALID_RESPONSE",
        message: "Google Books returned invalid data.",
      });
    }
  }
}
