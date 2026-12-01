import { describe, expect, test } from "bun:test";
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import { ReviewsService } from "./reviews.service";
import type { ReviewRepository } from "./reviews.repository";

function createRepository(
  overrides: Partial<ReviewRepository> = {},
): ReviewRepository {
  const now = new Date();
  return {
    bookExists: async () => true,
    reviewExists: async () => true,
    likeReview: async () => false,
    unlikeReview: async () => undefined,
    getLikedReviewIds: async (_userId, reviewIds) => reviewIds,
    findByBookAndUser: async () => null,
    findById: async () => null,
    createReview: async (input) => ({
      id: "review-1",
      ...input,
      createdAt: now,
      updatedAt: now,
    }),
    updateReview: async (id, input) => ({
      id,
      userId: "reader-1",
      bookId: "book-1",
      rating: input.rating ?? 4,
      content: input.content ?? "Bagus",
      createdAt: now,
      updatedAt: now,
    }),
    deleteReview: async () => undefined,
    ...overrides,
  };
}

describe("ReviewsService", () => {
  test("only the owner or admin can update or delete a review", async () => {
    const repository = createRepository({
      findById: async (id) => ({
        id,
        userId: "reader-1",
        bookId: "book-1",
        rating: 4,
        content: "Bagus",
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    });

    const service = new ReviewsService(repository);
    const updated = await service.updateReview(
      { id: "reader-1", role: "USER" },
      "review-1",
      { rating: 5 },
    );
    expect(updated.rating).toBe(5);

    await expect(
      service.updateReview({ id: "reader-2", role: "USER" }, "review-1", {
        rating: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      service.deleteReview({ id: "reader-2", role: "USER" }, "review-1"),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      service.deleteReview({ id: "moderator-1", role: "ADMIN" }, "review-1"),
    ).resolves.toEqual({ success: true });
  });

  test("surfaces duplicate review conflicts and missing books cleanly", async () => {
    const duplicateError = () =>
      new Prisma.PrismaClientKnownRequestError("duplicate", {
        code: "P2002",
        clientVersion: "test",
        meta: { target: ["userId", "bookId"] },
      });
    const service = new ReviewsService(
      createRepository({
        bookExists: async () => false,
        createReview: async () => {
          throw duplicateError();
        },
      }),
    );

    await expect(
      service.createReview(
        { id: "reader-1", role: "USER" },
        { bookId: "book-1", rating: 5, content: "Bagus" },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const duplicateService = new ReviewsService(
      createRepository({
        createReview: async () => {
          throw duplicateError();
        },
      }),
    );

    await expect(
      duplicateService.createReview(
        { id: "reader-1", role: "USER" },
        { bookId: "book-1", rating: 5, content: "Bagus" },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  test("makes like and unlike repeatable and scopes statuses to the active user", async () => {
    const calls: string[] = [];
    const service = new ReviewsService(
      createRepository({
        likeReview: async (userId, reviewId) => {
          calls.push(`like:${userId}:${reviewId}`);
          return calls.length === 1;
        },
        unlikeReview: async (userId, reviewId) => {
          calls.push(`unlike:${userId}:${reviewId}`);
        },
        getLikedReviewIds: async (userId) => {
          expect(userId).toBe("reader-2");
          return ["review-2"];
        },
      }),
    );
    const reader = { id: "reader-2", role: "USER" as const };

    await expect(service.likeReview(reader, "review-1")).resolves.toEqual({
      liked: true,
    });
    await expect(service.likeReview(reader, "review-1")).resolves.toEqual({
      liked: true,
    });
    await expect(service.unlikeReview(reader, "review-1")).resolves.toEqual({
      liked: false,
    });
    await expect(service.unlikeReview(reader, "review-1")).resolves.toEqual({
      liked: false,
    });
    await expect(
      service.getLikedReviewIds(reader, ["review-1", "review-2"]),
    ).resolves.toEqual({ reviewIds: ["review-2"] });
    expect(calls).toEqual([
      "like:reader-2:review-1",
      "like:reader-2:review-1",
      "unlike:reader-2:review-1",
      "unlike:reader-2:review-1",
    ]);
  });

  test("does not like or unlike an unknown review", async () => {
    const service = new ReviewsService(
      createRepository({ reviewExists: async () => false }),
    );

    await expect(
      service.likeReview({ id: "reader-1", role: "USER" }, "missing"),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.unlikeReview({ id: "reader-1", role: "USER" }, "missing"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
