import { afterEach, describe, expect, test } from "bun:test";
import {
  BadGatewayException,
  GatewayTimeoutException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { GoogleBooksApiProvider } from "./google-books.provider";

const originalFetch = globalThis.fetch;

function setFetch(
  implementation: (
    input: URL | RequestInfo,
    init?: RequestInit,
  ) => Promise<Response>,
) {
  globalThis.fetch = Object.assign(implementation, {
    preconnect: originalFetch.preconnect,
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("GoogleBooksApiProvider", () => {
  test("maps complete and minimal volume metadata and handles empty search results", async () => {
    setFetch(async (input) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/volumes")) {
        return Response.json({ items: [] });
      }
      return Response.json({
        id: "volume-1",
        volumeInfo: {
          title: "  Book Title ",
          authors: [" Writer "],
          description: " Description ",
          publishedDate: "2020-04-12",
          pageCount: 250,
          language: "en",
          publisher: "Press",
          imageLinks: { thumbnail: "http://books.example/cover.jpg" },
          industryIdentifiers: [
            { type: "ISBN_13", identifier: "9781234567890" },
          ],
        },
      });
    });
    const provider = new GoogleBooksApiProvider(undefined);

    await expect(
      provider.search("missing title", 1, 20),
    ).resolves.toEqual({
      items: [],
      pagination: {
        page: 1,
        pageSize: 20,
        total: 0,
        hasNextPage: false,
      },
    });
    await expect(provider.getVolume("volume-1")).resolves.toMatchObject({
      volumeId: "volume-1",
      title: "Book Title",
      authors: ["Writer"],
      description: "Description",
      isbn: "9781234567890",
      publishedYear: 2020,
      pageCount: 250,
      language: "en",
      coverImage: "https://books.example/cover.jpg",
      publisher: "Press",
    });
  });

  test("maps missing fields to nulls and rejects malformed provider data", async () => {
    setFetch(async () =>
      Response.json({
        items: [
          {
            id: "minimal",
            volumeInfo: { title: "Minimal" },
          },
        ],
      }),
    );
    const provider = new GoogleBooksApiProvider(undefined);

    await expect(
      provider.search("minimal", 1, 20),
    ).resolves.toMatchObject({
      items: [{
        volumeId: "minimal",
        authors: [],
        description: null,
        isbn: null,
        publishedYear: null,
        pageCount: null,
        language: null,
        coverImage: null,
        publisher: null,
      }],
    });

    setFetch(async () =>
      Response.json({ items: [{ id: "invalid", volumeInfo: {} }] }),
    );
    await expect(provider.search("invalid", 1, 20)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  test("maps provider rate limits, timeouts, and invalid JSON to explicit errors", async () => {
    const provider = new GoogleBooksApiProvider(undefined);
    setFetch(async () => new Response(null, { status: 429 }));
    await expect(provider.search("query", 1, 20)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    setFetch(async () => {
      const error = new Error("timeout");
      error.name = "TimeoutError";
      throw error;
    });
    await expect(provider.search("query", 1, 20)).rejects.toBeInstanceOf(
      GatewayTimeoutException,
    );

    setFetch(
      async () =>
        new Response("not-json", {
          headers: { "content-type": "application/json" },
        }),
    );
    await expect(provider.search("query", 1, 20)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  test("sends the API key only to Google and omits it from mapped results", async () => {
    let requestedUrl: URL | undefined;
    setFetch(async (input) => {
      requestedUrl = new URL(String(input));
      return Response.json({
        items: [{ id: "volume-1", volumeInfo: { title: "Book" } }],
      });
    });
    const provider = new GoogleBooksApiProvider("server-only-key");

    const results = await provider.search("query", 2, 20);
    expect(results.items).toHaveLength(1);
    expect(JSON.stringify(results)).not.toContain("server-only-key");
    expect(requestedUrl?.searchParams.get("key")).toBe("server-only-key");
    expect(requestedUrl?.searchParams.get("startIndex")).toBe("20");
  });

  test("maps provider totals and determines whether another page exists", async () => {
    setFetch(async (input) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("startIndex")).toBe("20");
      expect(url.searchParams.get("maxResults")).toBe("20");
      return Response.json({
        totalItems: 22,
        items: [{ id: "volume-21", volumeInfo: { title: "Twenty One" } }],
      });
    });
    const provider = new GoogleBooksApiProvider(undefined);

    await expect(provider.search("query", 2, 20)).resolves.toEqual({
      items: [
        expect.objectContaining({
          volumeId: "volume-21",
          title: "Twenty One",
        }),
      ],
      pagination: {
        page: 2,
        pageSize: 20,
        total: 22,
        hasNextPage: true,
      },
    });
  });
});
