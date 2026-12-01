import { Inject, Injectable } from "@nestjs/common";
import type { PublicProfileData, PublicProfileReview } from "@bookrate/types";
import type { ReviewQuery } from "@bookrate/validators";
import type { Prisma, PrismaClient } from "@bookrate/database";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const PUBLIC_PROFILE_REPOSITORY = Symbol("PUBLIC_PROFILE_REPOSITORY");

export interface PublicProfileRepository {
  getPublicProfile(
    id: string,
    query: ReviewQuery,
  ): Promise<PublicProfileData | null>;
}

const publicProfileSelect = {
  id: true,
  name: true,
  image: true,
  bio: true,
  createdAt: true,
  _count: { select: { reviews: true } },
} as const;

function getReviewOrder(
  query: ReviewQuery,
): Prisma.ReviewOrderByWithRelationInput[] {
  if (query.sort === "rating") {
    return [{ rating: query.direction }, { createdAt: "desc" }, { id: "asc" }];
  }
  if (query.sort === "likes") {
    return [
      { likes: { _count: query.direction } },
      { createdAt: "desc" },
      { id: "asc" },
    ];
  }
  return [{ createdAt: query.direction }, { id: "asc" }];
}

function toReview(review: {
  id: string;
  rating: number;
  content: string;
  createdAt: Date;
  book: { title: string; slug: string };
}): PublicProfileReview {
  return {
    id: review.id,
    rating: review.rating,
    content: review.content,
    createdAt: review.createdAt.toISOString(),
    book: review.book,
  };
}

@Injectable()
export class PrismaPublicProfileRepository implements PublicProfileRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async getPublicProfile(
    id: string,
    query: ReviewQuery,
  ): Promise<PublicProfileData | null> {
    const user = await this.database.user.findUnique({
      where: { id },
      select: publicProfileSelect,
    });
    if (!user) {
      return null;
    }

    const reviews = await this.database.review.findMany({
      where: { userId: id },
      orderBy: getReviewOrder(query),
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        rating: true,
        content: true,
        createdAt: true,
        book: { select: { title: true, slug: true } },
      },
    });

    const total = user._count.reviews;
    return {
      profile: {
        id: user.id,
        name: user.name ?? "Pembaca",
        image: user.image,
        bio: user.bio,
        joinedAt: user.createdAt.toISOString(),
        reviewCount: total,
      },
      reviews: reviews.map(toReview),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }
}
