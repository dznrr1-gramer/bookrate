import { Inject, Injectable } from "@nestjs/common";
import type { PrismaClient } from "@bookrate/database";
import type {
  UserDashboardActivity,
  UserDashboardData,
  UserDashboardFavorite,
  UserDashboardReview,
} from "@bookrate/types";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const USER_DASHBOARD_REPOSITORY = Symbol("USER_DASHBOARD_REPOSITORY");

export interface UserDashboardRepository {
  getDashboard(userId: string): Promise<UserDashboardData | null>;
  getProfile(userId: string): Promise<{
    id: string;
    email: string | null;
    name: string;
    image: string | null;
    bio: string | null;
    joinedAt: Date;
  } | null>;
  updateProfile(
    userId: string,
    input: { name?: string; bio?: string | null; image?: string | null },
  ): Promise<{
    id: string;
    email: string | null;
    name: string;
    image: string | null;
    bio: string | null;
    joinedAt: Date;
  } | null>;
}

const dashboardUserSelect = {
  id: true,
  email: true,
  name: true,
  image: true,
  bio: true,
  createdAt: true,
} as const;

function toFavorite(favorite: {
  id: string;
  createdAt: Date;
  book: {
    id: string;
    slug: string;
    title: string;
    coverImage: string | null;
    publishedYear: number | null;
    authors: { name: string }[];
  };
}): UserDashboardFavorite {
  return {
    id: favorite.id,
    createdAt: favorite.createdAt.toISOString(),
    book: {
      id: favorite.book.id,
      slug: favorite.book.slug,
      title: favorite.book.title,
      coverImage: favorite.book.coverImage,
      publishedYear: favorite.book.publishedYear,
      authors: favorite.book.authors.map((author) => author.name),
    },
  };
}

function toReview(review: {
  id: string;
  rating: number;
  content: string;
  createdAt: Date;
  _count: { likes: number };
  book: { slug: string; title: string };
}): UserDashboardReview {
  return {
    id: review.id,
    rating: review.rating,
    content: review.content,
    createdAt: review.createdAt.toISOString(),
    likeCount: review._count.likes,
    book: review.book,
  };
}

function toActivity(payload: {
  id: string;
  type: "review" | "favorite" | "readingList";
  title: string;
  createdAt: Date;
  book: { slug: string; title: string };
  description: string;
  status?: "WANT_TO_READ" | "CURRENTLY_READING" | "READ";
}): UserDashboardActivity {
  return {
    id: payload.id,
    type: payload.type,
    title: payload.title,
    createdAt: payload.createdAt.toISOString(),
    book: payload.book,
    description: payload.description,
    status: payload.status,
  };
}

function getCompletionTrend(updatedEntries: { updatedAt: Date }[], now: Date) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
    );
    return {
      month: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      booksRead: 0,
    };
  });
  const monthCounts = new Map(months.map((month) => [month.month, month]));

  for (const entry of updatedEntries) {
    const key = `${entry.updatedAt.getUTCFullYear()}-${String(entry.updatedAt.getUTCMonth() + 1).padStart(2, "0")}`;
    const month = monthCounts.get(key);
    if (month) {
      month.booksRead += 1;
    }
  }

  return months;
}

@Injectable()
export class PrismaUserDashboardRepository implements UserDashboardRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async getProfile(userId: string) {
    const user = await this.database.user.findUnique({
      where: { id: userId },
      select: dashboardUserSelect,
    });
    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name ?? "Pembaca",
      image: user.image,
      bio: user.bio,
      joinedAt: user.createdAt,
    };
  }

  async updateProfile(
    userId: string,
    input: { name?: string; bio?: string | null; image?: string | null },
  ) {
    const user = await this.database.user.update({
      where: { id: userId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.bio !== undefined ? { bio: input.bio } : {}),
        ...(input.image !== undefined ? { image: input.image } : {}),
      },
      select: dashboardUserSelect,
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name ?? "Pembaca",
      image: user.image,
      bio: user.bio,
      joinedAt: user.createdAt,
    };
  }

  async getDashboard(userId: string): Promise<UserDashboardData | null> {
    const user = await this.getProfile(userId);
    if (!user) {
      return null;
    }

    const now = new Date();
    const trendStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1),
    );
    const [
      favoriteCount,
      readingListCount,
      booksRead,
      wantToReadCount,
      currentlyReadingCount,
      reviewCount,
      recentFavorites,
      recentReviews,
      recentReadingList,
      completionEntries,
    ] = await Promise.all([
      this.database.favorite.count({ where: { userId } }),
      this.database.readingList.count({ where: { userId } }),
      this.database.readingList.count({
        where: { userId, status: "READ" },
      }),
      this.database.readingList.count({
        where: { userId, status: "WANT_TO_READ" },
      }),
      this.database.readingList.count({
        where: { userId, status: "CURRENTLY_READING" },
      }),
      this.database.review.count({ where: { userId } }),
      this.database.favorite.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 5,
        select: {
          id: true,
          createdAt: true,
          book: {
            select: {
              id: true,
              slug: true,
              title: true,
              coverImage: true,
              publishedYear: true,
              authors: { select: { name: true } },
            },
          },
        },
      }),
      this.database.review.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 5,
        select: {
          id: true,
          rating: true,
          content: true,
          createdAt: true,
          _count: { select: { likes: true } },
          book: { select: { slug: true, title: true } },
        },
      }),
      this.database.readingList.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        take: 5,
        select: {
          id: true,
          status: true,
          createdAt: true,
          book: { select: { slug: true, title: true } },
        },
      }),
      this.database.readingList.findMany({
        where: { userId, status: "READ", updatedAt: { gte: trendStart } },
        select: { updatedAt: true },
      }),
    ]);

    const activities: UserDashboardActivity[] = [
      ...recentReviews.map((review) =>
        toActivity({
          id: `review:${review.id}`,
          type: "review",
          title: "Review diterbitkan",
          createdAt: review.createdAt,
          book: review.book,
          description: `Anda menilai buku ini ${review.rating}/5`,
        }),
      ),
      ...recentReadingList.map((entry) =>
        toActivity({
          id: `reading:${entry.id}`,
          type: "readingList",
          title: "Status bacaan diperbarui",
          createdAt: entry.createdAt,
          book: entry.book,
          description: `Status: ${entry.status}`,
          status: entry.status,
        }),
      ),
      ...recentFavorites.map((favorite) =>
        toActivity({
          id: `favorite:${favorite.id}`,
          type: "favorite",
          title: "Buku ditambahkan ke favorit",
          createdAt: favorite.createdAt,
          book: { slug: favorite.book.slug, title: favorite.book.title },
          description: "Disimpan untuk dibaca nanti.",
        }),
      ),
    ]
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      )
      .slice(0, 8);

    return {
      profile: {
        id: user.id,
        name: user.name ?? "Pembaca",
        image: user.image,
        bio: user.bio,
        joinedAt: user.joinedAt.toISOString(),
      },
      stats: {
        booksRead,
        totalBooksRead: booksRead,
        reviews: reviewCount,
        readingList: readingListCount,
        favorites: favoriteCount,
        readingListByStatus: {
          WANT_TO_READ: wantToReadCount,
          CURRENTLY_READING: currentlyReadingCount,
          READ: booksRead,
        },
      },
      completionTrend: getCompletionTrend(completionEntries, now),
      recentFavorites: recentFavorites.map(toFavorite),
      recentReviews: recentReviews.map(toReview),
      activities,
    };
  }
}
