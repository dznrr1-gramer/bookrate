import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomepageBookCover } from "./homepage-book-cover";

const book = {
  id: "book-1",
  slug: "bumi",
  title: "Bumi",
  authors: ["Tere Liye"],
  categories: ["Fiksi"],
  genres: ["Fantasi"],
  coverImage: null,
  publishedYear: 2014,
  rating: null,
  reviewCount: 0,
};

describe("homepage book covers", () => {
  test("uses the cover image stored with the database book", () => {
    const markup = renderToStaticMarkup(
      createElement(HomepageBookCover, {
        book: { ...book, coverImage: "https://covers.example/bumi.jpg" },
      }),
    );

    expect(markup).toContain('src="https://covers.example/bumi.jpg"');
    expect(markup).toContain('alt="Sampul buku Bumi"');
  });

  test("creates a genre-themed illustrated cover when no image is available", () => {
    const markup = renderToStaticMarkup(
      createElement(HomepageBookCover, { book }),
    );

    expect(markup).toContain('aria-label="Sampul buku Bumi"');
    expect(markup).toContain(">Fantasi</span>");
    expect(markup).toContain("<svg");
    expect(markup).toContain("TERE LIYE");
  });
});
