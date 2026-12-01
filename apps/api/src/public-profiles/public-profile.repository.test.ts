import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaPublicProfileRepository } from "./public-profile.repository";

describe("PrismaPublicProfileRepository", () => {
  test("returns only public profile fields and paginated public reviews", async () => {
    let userQuery: unknown;
    let reviewQuery: unknown;
    const database = {
      user: {
        findUnique: async (args: unknown) => {
          userQuery = args;
          return {
            id: "reader-1",
            name: "Ayu Pembaca",
            image: null,
            bio: "Menikmati cerita.",
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
            _count: { reviews: 2 },
          };
        },
      },
      review: {
        findMany: async (args: unknown) => {
          reviewQuery = args;
          return [
            {
              id: "review-1",
              rating: 5,
              content: "Kisah yang berkesan.",
              createdAt: new Date("2026-01-02T00:00:00.000Z"),
              book: { title: "Laut Bercerita", slug: "laut-bercerita" },
            },
          ];
        },
      },
    };
    const repository = new PrismaPublicProfileRepository(
      database as unknown as PrismaClient,
    );

    const result = await repository.getPublicProfile("reader-1", {
      sort: "newest",
      direction: "desc",
      page: 2,
      pageSize: 1,
    });

    expect(result).toEqual({
      profile: {
        id: "reader-1",
        name: "Ayu Pembaca",
        image: null,
        bio: "Menikmati cerita.",
        joinedAt: "2026-01-01T00:00:00.000Z",
        reviewCount: 2,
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
      pagination: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
    });
    expect(userQuery).toEqual({
      where: { id: "reader-1" },
      select: {
        id: true,
        name: true,
        image: true,
        bio: true,
        createdAt: true,
        _count: { select: { reviews: true } },
      },
    });
    expect(reviewQuery).toMatchObject({
      where: { userId: "reader-1" },
      skip: 1,
      take: 1,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: {
        id: true,
        rating: true,
        content: true,
        createdAt: true,
        book: { select: { title: true, slug: true } },
      },
    });
    expect(JSON.stringify(result)).not.toMatch(
      /email|password|token|favorite|readingList|role/i,
    );
  });

  test("returns null without requesting reviews for a missing profile", async () => {
    let reviewQueryCount = 0;
    const database = {
      user: { findUnique: async () => null },
      review: {
        findMany: async () => {
          reviewQueryCount += 1;
          return [];
        },
      },
    };
    const repository = new PrismaPublicProfileRepository(
      database as unknown as PrismaClient,
    );

    await expect(
      repository.getPublicProfile("missing-reader", {
        sort: "newest",
        direction: "desc",
        page: 1,
        pageSize: 20,
      }),
    ).resolves.toBeNull();
    expect(reviewQueryCount).toBe(0);
  });
});
