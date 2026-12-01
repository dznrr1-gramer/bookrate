import { Inject, Injectable } from "@nestjs/common";
import type { PrismaClient } from "@bookrate/database";
import type { UserDashboardFavorite } from "@bookrate/types";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const FAVORITES_REPOSITORY = Symbol("FAVORITES_REPOSITORY");

export interface FavoritesRepository {
  bookExists(bookId: string): Promise<boolean>;
  list(userId: string): Promise<UserDashboardFavorite[]>;
  isFavorite(userId: string, bookId: string): Promise<boolean>;
  add(userId: string, bookId: string): Promise<UserDashboardFavorite>;
  remove(userId: string, bookId: string): Promise<void>;
}

const favoriteSelect = {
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
      authors: favorite.book.authors.map(({ name }) => name),
    },
  };
}

@Injectable()
export class PrismaFavoritesRepository implements FavoritesRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async bookExists(bookId: string): Promise<boolean> {
    const book = await this.database.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    return book !== null;
  }

  async list(userId: string) {
    const favorites = await this.database.favorite.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      select: favoriteSelect,
    });
    return favorites.map(toFavorite);
  }

  async isFavorite(userId: string, bookId: string): Promise<boolean> {
    const favorite = await this.database.favorite.findUnique({
      where: { userId_bookId: { userId, bookId } },
      select: { id: true },
    });
    return favorite !== null;
  }

  async add(userId: string, bookId: string) {
    const favorite = await this.database.favorite.upsert({
      where: { userId_bookId: { userId, bookId } },
      create: { userId, bookId },
      update: {},
      select: favoriteSelect,
    });
    return toFavorite(favorite);
  }

  async remove(userId: string, bookId: string): Promise<void> {
    await this.database.favorite.deleteMany({ where: { userId, bookId } });
  }
}
