import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import type {
  ReviewCreateInput,
  ReviewUpdateInput,
} from "@bookrate/validators";
import { assertUserAccess } from "../auth/authorization";
import { REVIEW_REPOSITORY, type ReviewRepository } from "./reviews.repository";

@Injectable()
export class ReviewsService {
  constructor(
    @Inject(REVIEW_REPOSITORY)
    private readonly repository: ReviewRepository,
  ) {}

  async getOwnReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    bookId: string,
  ) {
    return this.repository.findByBookAndUser(bookId, actor.id);
  }

  async likeReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    reviewId: string,
  ) {
    if (!(await this.repository.reviewExists(reviewId))) {
      throw new NotFoundException({
        code: "REVIEW_NOT_FOUND",
        message: "Review not found.",
      });
    }

    await this.repository.likeReview(actor.id, reviewId);
    return { liked: true as const };
  }

  async unlikeReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    reviewId: string,
  ) {
    if (!(await this.repository.reviewExists(reviewId))) {
      throw new NotFoundException({
        code: "REVIEW_NOT_FOUND",
        message: "Review not found.",
      });
    }

    await this.repository.unlikeReview(actor.id, reviewId);
    return { liked: false as const };
  }

  async getLikedReviewIds(
    actor: { id: string; role: "USER" | "ADMIN" },
    reviewIds: string[],
  ) {
    return {
      reviewIds: await this.repository.getLikedReviewIds(actor.id, reviewIds),
    };
  }

  async createReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    input: ReviewCreateInput,
  ) {
    const bookExists = await this.repository.bookExists(input.bookId);
    if (!bookExists) {
      throw new NotFoundException({
        code: "BOOK_NOT_FOUND",
        message: "Book not found.",
      });
    }

    try {
      return await this.repository.createReview({
        userId: actor.id,
        bookId: input.bookId,
        rating: input.rating,
        content: input.content,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "REVIEW_ALREADY_EXISTS",
          message: "You already reviewed this book.",
        });
      }
      throw error;
    }
  }

  async updateReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    reviewId: string,
    input: ReviewUpdateInput,
  ) {
    const review = await this.repository.findById(reviewId);
    if (!review) {
      throw new NotFoundException({
        code: "REVIEW_NOT_FOUND",
        message: "Review not found.",
      });
    }

    assertUserAccess(actor, review.userId);

    return this.repository.updateReview(reviewId, input);
  }

  async deleteReview(
    actor: { id: string; role: "USER" | "ADMIN" },
    reviewId: string,
  ) {
    const review = await this.repository.findById(reviewId);
    if (!review) {
      throw new NotFoundException({
        code: "REVIEW_NOT_FOUND",
        message: "Review not found.",
      });
    }

    assertUserAccess(actor, review.userId);
    await this.repository.deleteReview(reviewId);
    return { success: true as const };
  }
}
