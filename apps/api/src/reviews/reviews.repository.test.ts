import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaReviewRepository } from "./reviews.repository";

describe("PrismaReviewRepository likes", () => {
  test("is duplicate-safe under concurrent creates and deletes only the actor's like", async () => {
    const likes = new Set<string>();
    const database = {
      review: {
        findUnique: async () => ({ id: "review-1" }),
      },
      reviewLike: {
        createMany: async ({
          data,
        }: {
          data: { userId: string; reviewId: string };
        }) => {
          const key = `${data.userId}:${data.reviewId}`;
          if (likes.has(key)) {
            return { count: 0 };
          }
          likes.add(key);
          return { count: 1 };
        },
        deleteMany: async ({
          where,
        }: {
          where: { userId: string; reviewId: string };
        }) => ({
          count: Number(likes.delete(`${where.userId}:${where.reviewId}`)),
        }),
        findMany: async ({
          where,
        }: {
          where: { userId: string; reviewId: { in: string[] } };
        }) =>
          where.reviewId.in.flatMap((reviewId) =>
            likes.has(`${where.userId}:${reviewId}`) ? [{ reviewId }] : [],
          ),
      },
    };
    const repository = new PrismaReviewRepository(
      database as unknown as PrismaClient,
    );

    const duplicateCreates = await Promise.all([
      repository.likeReview("reader-1", "review-1"),
      repository.likeReview("reader-1", "review-1"),
    ]);
    expect(duplicateCreates.filter(Boolean)).toHaveLength(1);
    await repository.likeReview("reader-2", "review-1");
    expect(
      await repository.getLikedReviewIds("reader-1", ["review-1"]),
    ).toEqual(["review-1"]);

    await repository.unlikeReview("reader-1", "review-1");
    await repository.unlikeReview("reader-1", "review-1");
    expect(
      await repository.getLikedReviewIds("reader-1", ["review-1"]),
    ).toEqual([]);
    expect(
      await repository.getLikedReviewIds("reader-2", ["review-1"]),
    ).toEqual(["review-1"]);
  });
});
