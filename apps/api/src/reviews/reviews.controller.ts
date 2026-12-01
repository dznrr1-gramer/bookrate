import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Put,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
  idSchema,
  reviewLikeQuerySchema,
  reviewCreateSchema,
  reviewUpdateSchema,
  type ReviewCreateInput,
  type ReviewLikeQuery,
  type ReviewUpdateInput,
} from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ReviewsService } from "./reviews.service";

interface AuthenticatedRequest extends Request {
  user: { id: string; role: "USER" | "ADMIN" };
}

@ApiTags("reviews")
@Controller("reviews")
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get("likes/me")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the active user's liked review IDs" })
  getLikedReviewIds(
    @Query(new ZodValidationPipe(reviewLikeQuerySchema))
    query: ReviewLikeQuery,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.getLikedReviewIds(request.user, query.reviewIds);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the active user's review for a book" })
  getOwnReview(
    @Query("bookId", new ZodValidationPipe(idSchema)) bookId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.getOwnReview(request.user, bookId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Create a review for a book" })
  createReview(
    @Body(new ZodValidationPipe(reviewCreateSchema)) input: ReviewCreateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.createReview(request.user, input);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Update a review owned by the active user" })
  updateReview(
    @Param("id", new ZodValidationPipe(idSchema)) reviewId: string,
    @Body(new ZodValidationPipe(reviewUpdateSchema)) input: ReviewUpdateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.updateReview(request.user, reviewId, input);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Delete a review owned by the active user" })
  deleteReview(
    @Param("id", new ZodValidationPipe(idSchema)) reviewId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.deleteReview(request.user, reviewId);
  }

  @Put(":id/likes")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Like a review idempotently" })
  likeReview(
    @Param("id", new ZodValidationPipe(idSchema)) reviewId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.likeReview(request.user, reviewId);
  }

  @Delete(":id/likes")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Remove the active user's like from a review" })
  unlikeReview(
    @Param("id", new ZodValidationPipe(idSchema)) reviewId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reviews.unlikeReview(request.user, reviewId);
  }
}
