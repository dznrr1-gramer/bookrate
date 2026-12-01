import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PublicProfileView } from "./public-profile-client";

describe("BookRate public reader profiles", () => {
  test("renders public profile details and links to the reader's book reviews", () => {
    const markup = renderToStaticMarkup(
      createElement(PublicProfileView, {
        initialQuery: "",
        data: {
          profile: {
            id: "reader-1",
            name: "Ayu Pembaca",
            image: null,
            bio: "Menikmati cerita dan berbagi rekomendasi bacaan.",
            joinedAt: "2026-01-01T00:00:00.000Z",
            reviewCount: 1,
          },
          reviews: [
            {
              id: "review-1",
              rating: 5,
              content: "Kisah yang berkesan.",
              createdAt: "2026-01-02T00:00:00.000Z",
              book: { title: "Laut Bercerita", slug: "laut-bercerita" },
            },
          ],
          pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
        },
      }),
    );

    expect(markup).toContain("Ayu Pembaca");
    expect(markup).toContain("Menikmati cerita dan berbagi rekomendasi bacaan.");
    expect(markup).toContain("Kisah yang berkesan.");
    expect(markup).toContain('href="/books/laut-bercerita"');
    expect(markup).not.toMatch(/email|password|token|favorite|readingList/i);
  });
});
