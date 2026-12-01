import { Inject, Injectable } from "@nestjs/common";
import { Prisma, PrismaClient } from "@bookrate/database";
import type { ReviewUpdateInput } from "@bookrate/validators";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const REVIEW_REPOSITORY = Symbol("REVIEW_REPOSITORY");

export interface ReviewRepository {
  bookExists(bookId: string): Promise<boolean>;
  reviewExists(reviewId: string): Promise<boolean>;
  likeReview(userId: string, reviewId: string): Promise<boolean>;
  unlikeReview(userId: string, reviewId: string): Promise<void>;
  getLikedReviewIds(userId: string, reviewIds: string[]): Promise<string[]>;
  findByBookAndUser(
    bookId: string,
    userId: string,
  ): Promise<{
    id: string;
    userId: string;
    bookId: string;
    rating: number;
    content: string;
    createdAt: Date;
    updatedAt: Date;
  } | null>;
  findById(id: string): Promise<{
    id: string;
    userId: string;
    bookId: string;
    rating: number;
    content: string;
    createdAt: Date;
    updatedAt: Date;
  } | null>;
  createReview(input: {
    userId: string;
    bookId: string;
    rating: number;
    content: string;
  }): Promise<{
    id: string;
    userId: string;
    bookId: string;
    rating: number;
    content: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
  updateReview(
    id: string,
    input: ReviewUpdateInput,
  ): Promise<{
    id: string;
    userId: string;
    bookId: string;
    rating: number;
    content: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
  deleteReview(id: string): Promise<void>;
}

const reviewSelect = {
  id: true,
  userId: true,
  bookId: true,
  rating: true,
  content: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class PrismaReviewRepository implements ReviewRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async reviewExists(reviewId: string): Promise<boolean> {
    const review = await this.database.review.findUnique({
      where: { id: reviewId },
      select: { id: true },
    });
    return review !== null;
  }

  async likeReview(userId: string, reviewId: string): Promise<boolean> {
    const result = await this.database.reviewLike.createMany({
      data: { userId, reviewId },
      skipDuplicates: true,
    });
    return result.count > 0;
  }

  async unlikeReview(userId: string, reviewId: string): Promise<void> {
    await this.database.reviewLike.deleteMany({
      where: { userId, reviewId },
    });
  }

  async getLikedReviewIds(
    userId: string,
    reviewIds: string[],
  ): Promise<string[]> {
    if (reviewIds.length === 0) {
      return [];
    }

    const likes = await this.database.reviewLike.findMany({
      where: { userId, reviewId: { in: reviewIds } },
      select: { reviewId: true },
    });
    return likes.map(({ reviewId }) => reviewId);
  }

  async findByBookAndUser(bookId: string, userId: string) {
    return this.database.review.findUnique({
      where: { userId_bookId: { userId, bookId } },
      select: reviewSelect,
    });
  }

  async bookExists(bookId: string): Promise<boolean> {
    const book = await this.database.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    return book !== null;
  }

  async findById(id: string) {
    return this.database.review.findUnique({
      where: { id },
      select: reviewSelect,
    });
  }

  async createReview(input: {
    userId: string;
    bookId: string;
    rating: number;
    content: string;
  }) {
    return this.database.review.create({
      data: {
        userId: input.userId,
        bookId: input.bookId,
        rating: input.rating,
        content: input.content.trim(),
      },
      select: reviewSelect,
    });
  }

  async updateReview(id: string, input: ReviewUpdateInput) {
    const updateData: Prisma.ReviewUpdateInput = {};
    if (input.rating !== undefined) {
      updateData.rating = input.rating;
    }
    if (input.content !== undefined) {
      updateData.content = input.content.trim();
    }

    const review = await this.database.review.update({
      where: { id },
      data: updateData,
      select: reviewSelect,
    });

    return review;
  }

  async deleteReview(id: string): Promise<void> {
    await this.database.review.delete({ where: { id } });
  }
}
