import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaUserDashboardRepository } from "./user-dashboard.repository";

describe("PrismaUserDashboardRepository", () => {
  test("returns a dashboard summary for the active user", async () => {
    const now = new Date();
    const database = {
      user: {
        findUnique: async () => ({
          id: "reader-1",
          name: "Raka Pembaca",
          image: null,
          bio: "Mencari buku baru.",
          createdAt: new Date("2026-02-01T00:00:00.000Z"),
        }),
      },
      favorite: {
        count: async () => 2,
        findMany: async () => [
          {
            id: "favorite-1",
            createdAt: new Date("2026-02-03T00:00:00.000Z"),
            book: {
              id: "book-1",
              slug: "laut-bercerita",
              title: "Laut Bercerita",
              coverImage: null,
              publishedYear: 2017,
              authors: [{ name: "Leila S. Chudori" }],
            },
          },
        ],
      },
      readingList: {
        count: async (args: { where?: { status?: string } }) => {
          if (args.where?.status) return 1;
          return 3;
        },
        findMany: async () => [
          {
            id: "reading-1",
            status: "READ",
            createdAt: new Date("2026-02-04T00:00:00.000Z"),
            updatedAt: now,
            book: { slug: "laut-bercerita", title: "Laut Bercerita" },
          },
        ],
      },
      review: {
        count: async () => 2,
        findMany: async () => [
          {
            id: "review-1",
            rating: 5,
            content: "Kisah yang berkesan.",
            createdAt: new Date("2026-02-02T00:00:00.000Z"),
            _count: { likes: 3 },
            book: { slug: "laut-bercerita", title: "Laut Bercerita" },
          },
        ],
      },
    };

    const repository = new PrismaUserDashboardRepository(
      database as unknown as PrismaClient,
    );

    const result = await repository.getDashboard("reader-1");

    expect(result).toMatchObject({
      profile: {
        id: "reader-1",
        name: "Raka Pembaca",
        bio: "Mencari buku baru.",
      },
      stats: {
        booksRead: 1,
        totalBooksRead: 1,
        reviews: 2,
        readingList: 3,
        favorites: 2,
        readingListByStatus: {
          WANT_TO_READ: 1,
          CURRENTLY_READING: 1,
          READ: 1,
        },
      },
      recentReviews: [
        {
          rating: 5,
          likeCount: 3,
          book: { title: "Laut Bercerita" },
        },
      ],
      recentFavorites: [
        {
          book: { title: "Laut Bercerita", authors: ["Leila S. Chudori"] },
        },
      ],
      activities: expect.arrayContaining([
        expect.objectContaining({
          type: "review",
          title: "Review diterbitkan",
        }),
        expect.objectContaining({
          type: "readingList",
          title: "Status bacaan diperbarui",
        }),
        expect.objectContaining({
          type: "favorite",
          title: "Buku ditambahkan ke favorit",
        }),
      ]),
    });
    expect(result?.completionTrend).toHaveLength(6);
    expect(
      result?.completionTrend.reduce((sum, month) => sum + month.booksRead, 0),
    ).toBe(1);
  });

  test("returns null when the dashboard user does not exist", async () => {
    const database = {
      user: { findUnique: async () => null },
      favorite: { count: async () => 0, findMany: async () => [] },
      readingList: { count: async () => 0, findMany: async () => [] },
      review: { count: async () => 0, findMany: async () => [] },
    };

    const repository = new PrismaUserDashboardRepository(
      database as unknown as PrismaClient,
    );

    await expect(repository.getDashboard("missing-reader")).resolves.toBeNull();
  });
});
