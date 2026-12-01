import {
  BadGatewayException,
  GatewayTimeoutException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { z } from "zod";
import type {
  OpenLibrarySearchResponse,
  OpenLibrarySearchResult,
} from "@bookrate/types";

export const OPEN_LIBRARY_CONTACT = Symbol("OPEN_LIBRARY_CONTACT");

const descriptionSchema = z.union([
  z.string(),
  z.object({ value: z.string() }).passthrough(),
]);

const searchDocumentSchema = z
  .object({
    key: z.string().max(256),
    title: z.string().trim().min(1).max(1_000),
    author_name: z.array(z.string().max(500)).optional(),
    description: descriptionSchema.optional(),
    isbn: z.array(z.string().max(32)).optional(),
    first_publish_year: z.number().int().optional(),
    number_of_pages_median: z.number().int().optional(),
    language: z.array(z.string().max(100)).optional(),
    cover_i: z.number().int().positive().optional(),
    publisher: z.array(z.string().max(500)).optional(),
  })
  .passthrough();

const searchResponseSchema = z
  .object({
    numFound: z.number().int().nonnegative().max(10_000_000),
    docs: z.array(searchDocumentSchema).max(20),
  })
  .passthrough();

const searchFields = [
  "key",
  "title",
  "author_name",
  "isbn",
  "first_publish_year",
  "edition_key",
  "cover_i",
  "number_of_pages_median",
  "language",
  "publisher",
].join(",");

const importFields = `${searchFields},description`;
const isbnPattern = /^(?:\d{13}|\d{9}[\dX])$/i;

export interface OpenLibraryProvider {
  search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<OpenLibrarySearchResponse>;
  getWork(workId: string): Promise<OpenLibrarySearchResult>;
}

function descriptionText(
  description: z.infer<typeof descriptionSchema> | undefined,
): string | null {
  const value =
    typeof description === "string" ? description : description?.value;
  return value?.trim().slice(0, 20_000) || null;
}

function mapDocument(
  document: z.infer<typeof searchDocumentSchema>,
): OpenLibrarySearchResult | null {
  const match = /^\/works\/(OL\d+W)$/.exec(document.key);
  if (!match) return null;

  const rawIsbn =
    document.isbn?.find((isbn) =>
      isbnPattern.test(isbn.replace(/[\s-]/g, "")),
    ) ?? null;
  const isbn = rawIsbn?.replace(/[\s-]/g, "").toUpperCase() ?? null;
  const publishedYear = document.first_publish_year;
  const coverId = document.cover_i;

  return {
    workId: match[1],
    title: document.title.trim().slice(0, 240),
    authors: (document.author_name ?? [])
      .map((author) => author.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 20),
    description: descriptionText(document.description),
    isbn,
    publishedYear:
      publishedYear &&
      publishedYear > 0 &&
      publishedYear <= new Date().getFullYear() + 1
        ? publishedYear
        : null,
    pageCount:
      document.number_of_pages_median &&
      document.number_of_pages_median > 0 &&
      document.number_of_pages_median <= 100_000
        ? document.number_of_pages_median
        : null,
    language: document.language?.[0]?.trim().slice(0, 35) || null,
    coverImage: coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`
      : null,
    publisher: document.publisher?.[0]?.trim().slice(0, 80) || null,
  };
}

@Injectable()
export class OpenLibraryApiProvider implements OpenLibraryProvider {
  private readonly baseUrl = "https://openlibrary.org/search.json";
  private readonly cache = new Map<
    string,
    { expiresAt: number; data: unknown }
  >();
  private requestQueue: Promise<void> = Promise.resolve();
  private lastRequestAt = 0;

  constructor(
    @Inject(OPEN_LIBRARY_CONTACT)
    private readonly contactEmail: string | undefined,
  ) {}

  async search(
    query: string,
    page: number,
    pageSize: number,
  ): Promise<OpenLibrarySearchResponse> {
    const url = new URL(this.baseUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("page", String(page));
    url.searchParams.set("limit", String(pageSize));
    url.searchParams.set("fields", searchFields);

    const response = await this.request(url);
    const parsed = searchResponseSchema.safeParse(response);
    if (!parsed.success) {
      throw new BadGatewayException({
        code: "OPEN_LIBRARY_INVALID_RESPONSE",
        message: "Open Library returned invalid search data.",
      });
    }

    const items = parsed.data.docs.flatMap((document) => {
      const book = mapDocument(document);
      return book ? [book] : [];
    });
    const total = parsed.data.numFound;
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

  async getWork(workId: string): Promise<OpenLibrarySearchResult> {
    const url = new URL(this.baseUrl);
    url.searchParams.set("q", `key:/works/${workId}`);
    url.searchParams.set("page", "1");
    url.searchParams.set("limit", "1");
    url.searchParams.set("fields", importFields);

    const response = await this.request(url);
    const parsed = searchResponseSchema.safeParse(response);
    if (!parsed.success) {
      throw new BadGatewayException({
        code: "OPEN_LIBRARY_INVALID_RESPONSE",
        message: "Open Library returned invalid book data.",
      });
    }

    const match = parsed.data.docs.find(
      (document) => document.key === `/works/${workId}`,
    );
    const book = match ? mapDocument(match) : null;
    if (!book) {
      throw new NotFoundException({
        code: "OPEN_LIBRARY_WORK_NOT_FOUND",
        message: "The requested Open Library work was not found.",
      });
    }
    return book;
  }

  private async request(url: URL): Promise<unknown> {
    const key = url.toString();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const previousRequest = this.requestQueue;
    let releaseRequest: () => void = () => {};
    this.requestQueue = new Promise<void>((resolve) => {
      releaseRequest = resolve;
    });
    await previousRequest;

    try {
      const waitMs = Math.max(0, 1_000 - (Date.now() - this.lastRequestAt));
      if (waitMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }

      const headers = new Headers({
        Accept: "application/json",
        "User-Agent": this.contactEmail
          ? `BookRate (contact: ${this.contactEmail})`
          : "BookRate (book discovery)",
      });
      this.lastRequestAt = Date.now();

      let response: Response;
      try {
        response = await fetch(url, {
          headers,
          signal: AbortSignal.timeout(8_000),
        });
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError")
        ) {
          throw new GatewayTimeoutException({
            code: "OPEN_LIBRARY_TIMEOUT",
            message: "Open Library did not respond in time.",
          });
        }
        throw new ServiceUnavailableException({
          code: "OPEN_LIBRARY_UNAVAILABLE",
          message: "Open Library is temporarily unavailable.",
        });
      }

      if (response.status === 404) {
        throw new NotFoundException({
          code: "OPEN_LIBRARY_WORK_NOT_FOUND",
          message: "The requested Open Library work was not found.",
        });
      }
      if (!response.ok) {
        throw new ServiceUnavailableException({
          code:
            response.status === 429
              ? "OPEN_LIBRARY_RATE_LIMITED"
              : "OPEN_LIBRARY_UNAVAILABLE",
          message: "Open Library is temporarily unavailable.",
        });
      }

      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new BadGatewayException({
          code: "OPEN_LIBRARY_INVALID_RESPONSE",
          message: "Open Library returned invalid data.",
        });
      }

      if (this.cache.size >= 100) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey) this.cache.delete(oldestKey);
      }
      this.cache.set(key, { expiresAt: Date.now() + 5 * 60_000, data });
      return data;
    } finally {
      releaseRequest();
    }
  }
}
