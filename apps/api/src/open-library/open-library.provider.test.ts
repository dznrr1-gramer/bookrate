import { afterEach, describe, expect, test } from "bun:test";
import {
  BadGatewayException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { OpenLibraryApiProvider } from "./open-library.provider";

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

describe("OpenLibraryApiProvider", () => {
  test("searches Open Library and maps common catalog metadata", async () => {
    let requestedUrl: URL | undefined;
    let requestHeaders: Headers | undefined;
    setFetch(async (input, init) => {
      requestedUrl = new URL(String(input));
      requestHeaders = new Headers(init?.headers);
      return Response.json({
        numFound: 22,
        docs: [
          {
            key: "/works/OL123W",
            title: " A Book ",
            author_name: [" An Author "],
            isbn: ["9781234567890", "invalid"],
            first_publish_year: 2020,
            number_of_pages_median: 240,
            language: ["eng"],
            cover_i: 12345,
            publisher: ["A Publisher"],
          },
        ],
      });
    });
    const provider = new OpenLibraryApiProvider("reader@example.test");

    await expect(provider.search("A Book", 2, 20)).resolves.toEqual({
      items: [
        {
          workId: "OL123W",
          title: "A Book",
          authors: ["An Author"],
          description: null,
          isbn: "9781234567890",
          publishedYear: 2020,
          pageCount: 240,
          language: "eng",
          coverImage: "https://covers.openlibrary.org/b/id/12345-M.jpg",
          publisher: "A Publisher",
        },
      ],
      pagination: {
        page: 2,
        pageSize: 20,
        total: 22,
        hasNextPage: true,
      },
    });
    expect(requestedUrl?.searchParams.get("page")).toBe("2");
    expect(requestedUrl?.searchParams.get("limit")).toBe("20");
    expect(requestHeaders?.get("user-agent")).toContain("reader@example.test");
  });

  test("loads import metadata by exact work ID and rejects malformed provider data", async () => {
    setFetch(async (input) => {
      const url = new URL(String(input));
      expect(url.searchParams.get("q")).toBe("key:/works/OL123W");
      return Response.json({
        numFound: 1,
        docs: [
          {
            key: "/works/OL123W",
            title: "A Book",
            author_name: ["An Author"],
            description: "Description",
            isbn: [],
          },
        ],
      });
    });
    const provider = new OpenLibraryApiProvider(undefined);

    await expect(provider.getWork("OL123W")).resolves.toMatchObject({
      workId: "OL123W",
      description: "Description",
    });

    setFetch(async () => Response.json({ unexpected: true }));
    await expect(provider.search("A Book", 1, 20)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  test("surfaces upstream service failures", async () => {
    setFetch(async () => new Response(null, { status: 503 }));
    const provider = new OpenLibraryApiProvider(undefined);

    await expect(provider.search("A Book", 1, 20)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
