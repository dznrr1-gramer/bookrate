import { Inject, Injectable } from "@nestjs/common";
import { Prisma, type PrismaClient } from "@bookrate/database";
import type {
  AdminUserUpdateInput,
  AuthorCreateInput,
  AuthorUpdateInput,
  BookCreateInput,
  BookUpdateInput,
  CategoryCreateInput,
  CategoryUpdateInput,
  GenreCreateInput,
  GenreUpdateInput,
  HomepageFeaturedBookInput,
  PublisherCreateInput,
  PublisherUpdateInput,
} from "@bookrate/validators";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const ADMIN_REPOSITORY = Symbol("ADMIN_REPOSITORY");

export interface AdminRepository {
  getSummary(): Promise<{
    books: number;
    users: number;
    suspendedUsers: number;
    reviews: number;
    reviewLikes: number;
  }>;
  listBooks(): Promise<unknown[]>;
  createBook(input: BookCreateInput, actorId: string): Promise<unknown>;
  updateBook(
    id: string,
    input: BookUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  deleteBook(id: string, actorId: string): Promise<boolean>;
  listAuthors(): Promise<unknown[]>;
  createAuthor(input: AuthorCreateInput, actorId: string): Promise<unknown>;
  updateAuthor(
    id: string,
    input: AuthorUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  deleteAuthor(id: string, actorId: string): Promise<boolean>;
  listPublishers(): Promise<unknown[]>;
  createPublisher(
    input: PublisherCreateInput,
    actorId: string,
  ): Promise<unknown>;
  updatePublisher(
    id: string,
    input: PublisherUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  deletePublisher(id: string, actorId: string): Promise<boolean>;
  listCategories(): Promise<unknown[]>;
  createCategory(input: CategoryCreateInput, actorId: string): Promise<unknown>;
  updateCategory(
    id: string,
    input: CategoryUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  deleteCategory(id: string, actorId: string): Promise<boolean>;
  listGenres(): Promise<unknown[]>;
  createGenre(input: GenreCreateInput, actorId: string): Promise<unknown>;
  updateGenre(
    id: string,
    input: GenreUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  deleteGenre(id: string, actorId: string): Promise<boolean>;
  listUsers(): Promise<unknown[]>;
  updateUser(
    id: string,
    input: AdminUserUpdateInput,
    actorId: string,
  ): Promise<unknown | null>;
  listReviews(): Promise<unknown[]>;
  deleteReview(id: string, actorId: string): Promise<boolean>;
  getFeaturedBook(): Promise<unknown | null>;
  setFeaturedBook(
    input: HomepageFeaturedBookInput,
    actorId: string,
  ): Promise<unknown | null>;
}

const adminBookSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  isbn: true,
  publishedYear: true,
  pageCount: true,
  language: true,
  coverImage: true,
  googleBooksVolumeId: true,
  isFeatured: true,
  publisher: { select: { id: true, name: true } },
  authors: { select: { id: true, name: true } },
  categories: { select: { id: true, name: true, slug: true } },
  genres: { select: { id: true, name: true, slug: true } },
  _count: { select: { reviews: true } },
} as const;

const taxonomySelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  _count: { select: { books: true } },
} as const;

function bookCreateData(input: BookCreateInput): Prisma.BookCreateInput {
  return {
    title: input.title,
    slug: input.slug,
    description: input.description,
    isbn: input.isbn,
    publishedYear: input.publishedYear,
    pageCount: input.pageCount,
    language: input.language,
    coverImage: input.coverImage,
    googleBooksVolumeId: input.googleBooksVolumeId,
    ...(input.publisherId
      ? { publisher: { connect: { id: input.publisherId } } }
      : {}),
    authors: { connect: input.authorIds.map((id) => ({ id })) },
    categories: { connect: input.categoryIds.map((id) => ({ id })) },
    genres: { connect: input.genreIds.map((id) => ({ id })) },
  };
}

function bookUpdateData(input: BookUpdateInput): Prisma.BookUpdateInput {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.slug !== undefined ? { slug: input.slug } : {}),
    ...(input.description !== undefined
      ? { description: input.description }
      : {}),
    ...(input.isbn !== undefined ? { isbn: input.isbn } : {}),
    ...(input.publishedYear !== undefined
      ? { publishedYear: input.publishedYear }
      : {}),
    ...(input.pageCount !== undefined ? { pageCount: input.pageCount } : {}),
    ...(input.language !== undefined ? { language: input.language } : {}),
    ...(input.coverImage !== undefined ? { coverImage: input.coverImage } : {}),
    ...(input.googleBooksVolumeId !== undefined
      ? { googleBooksVolumeId: input.googleBooksVolumeId }
      : {}),
    ...(input.authorIds !== undefined
      ? { authors: { set: input.authorIds.map((id) => ({ id })) } }
      : {}),
    ...(input.categoryIds !== undefined
      ? { categories: { set: input.categoryIds.map((id) => ({ id })) } }
      : {}),
    ...(input.genreIds !== undefined
      ? { genres: { set: input.genreIds.map((id) => ({ id })) } }
      : {}),
    ...(input.publisherId !== undefined
      ? {
          publisher: input.publisherId
            ? { connect: { id: input.publisherId } }
            : { disconnect: true },
        }
      : {}),
  };
}

@Injectable()
export class PrismaAdminRepository implements AdminRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  getSummary() {
    return Promise.all([
      this.database.book.count(),
      this.database.user.count(),
      this.database.user.count({ where: { isSuspended: true } }),
      this.database.review.count(),
      this.database.reviewLike.count(),
    ]).then(([books, users, suspendedUsers, reviews, reviewLikes]) => ({
      books,
      users,
      suspendedUsers,
      reviews,
      reviewLikes,
    }));
  }

  listBooks() {
    return this.database.book.findMany({
      orderBy: [{ title: "asc" }, { id: "asc" }],
      take: 100,
      select: adminBookSelect,
    });
  }

  async createBook(input: BookCreateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const book = await transaction.book.create({
        data: bookCreateData(input),
        select: adminBookSelect,
      });
      await this.audit(transaction, actorId, "create", "book", book.id);
      return book;
    });
  }

  async updateBook(id: string, input: BookUpdateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const exists = await transaction.book.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) return null;
      const book = await transaction.book.update({
        where: { id },
        data: bookUpdateData(input),
        select: adminBookSelect,
      });
      await this.audit(transaction, actorId, "update", "book", id);
      return book;
    });
  }

  async deleteBook(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const exists = await transaction.book.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) return false;
      await this.audit(transaction, actorId, "delete", "book", id);
      await transaction.book.delete({ where: { id } });
      return true;
    });
  }

  listAuthors() {
    return this.database.author.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 200,
      select: {
        id: true,
        name: true,
        bio: true,
        _count: { select: { books: true } },
      },
    });
  }

  async createAuthor(input: AuthorCreateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const author = await transaction.author.create({
        data: input,
        select: { id: true, name: true, bio: true },
      });
      await this.audit(transaction, actorId, "create", "author", author.id);
      return author;
    });
  }

  async updateAuthor(id: string, input: AuthorUpdateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.author.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return null;
      }
      const author = await transaction.author.update({
        where: { id },
        data: input,
        select: { id: true, name: true, bio: true },
      });
      await this.audit(transaction, actorId, "update", "author", id);
      return author;
    });
  }

  async deleteAuthor(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.author.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return false;
      }
      await this.audit(transaction, actorId, "delete", "author", id);
      await transaction.author.delete({ where: { id } });
      return true;
    });
  }

  listPublishers() {
    return this.database.publisher.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 200,
      select: { id: true, name: true, _count: { select: { books: true } } },
    });
  }

  async createPublisher(input: PublisherCreateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const publisher = await transaction.publisher.create({
        data: input,
        select: { id: true, name: true },
      });
      await this.audit(
        transaction,
        actorId,
        "create",
        "publisher",
        publisher.id,
      );
      return publisher;
    });
  }

  async updatePublisher(
    id: string,
    input: PublisherUpdateInput,
    actorId: string,
  ) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.publisher.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return null;
      }
      const publisher = await transaction.publisher.update({
        where: { id },
        data: input,
        select: { id: true, name: true },
      });
      await this.audit(transaction, actorId, "update", "publisher", id);
      return publisher;
    });
  }

  async deletePublisher(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.publisher.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return false;
      }
      await this.audit(transaction, actorId, "delete", "publisher", id);
      await transaction.publisher.delete({ where: { id } });
      return true;
    });
  }

  listCategories() {
    return this.database.category.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 200,
      select: taxonomySelect,
    });
  }

  async createCategory(input: CategoryCreateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const category = await transaction.category.create({
        data: input,
        select: taxonomySelect,
      });
      await this.audit(transaction, actorId, "create", "category", category.id);
      return category;
    });
  }

  async updateCategory(
    id: string,
    input: CategoryUpdateInput,
    actorId: string,
  ) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.category.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return null;
      }
      const category = await transaction.category.update({
        where: { id },
        data: input,
        select: taxonomySelect,
      });
      await this.audit(transaction, actorId, "update", "category", id);
      return category;
    });
  }

  async deleteCategory(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.category.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return false;
      }
      await this.audit(transaction, actorId, "delete", "category", id);
      await transaction.category.delete({ where: { id } });
      return true;
    });
  }

  listGenres() {
    return this.database.genre.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }],
      take: 200,
      select: taxonomySelect,
    });
  }

  async createGenre(input: GenreCreateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const genre = await transaction.genre.create({
        data: input,
        select: taxonomySelect,
      });
      await this.audit(transaction, actorId, "create", "genre", genre.id);
      return genre;
    });
  }

  async updateGenre(id: string, input: GenreUpdateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.genre.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return null;
      }
      const genre = await transaction.genre.update({
        where: { id },
        data: input,
        select: taxonomySelect,
      });
      await this.audit(transaction, actorId, "update", "genre", id);
      return genre;
    });
  }

  async deleteGenre(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        !(await transaction.genre.findUnique({
          where: { id },
          select: { id: true },
        }))
      ) {
        return false;
      }
      await this.audit(transaction, actorId, "delete", "genre", id);
      await transaction.genre.delete({ where: { id } });
      return true;
    });
  }

  listUsers() {
    return this.database.user.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isSuspended: true,
        createdAt: true,
        _count: { select: { reviews: true } },
      },
    });
  }

  async updateUser(id: string, input: AdminUserUpdateInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const exists = await transaction.user.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) return null;
      const user = await transaction.user.update({
        where: { id },
        data: input,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isSuspended: true,
        },
      });
      if (input.isSuspended) {
        await transaction.session.deleteMany({ where: { userId: id } });
      }
      await this.audit(transaction, actorId, "update", "user", id, input);
      return user;
    });
  }

  listReviews() {
    return this.database.review.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 100,
      select: {
        id: true,
        rating: true,
        content: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        book: { select: { id: true, title: true, slug: true } },
        _count: { select: { likes: true } },
      },
    });
  }

  async deleteReview(id: string, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      const exists = await transaction.review.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) return false;
      await this.audit(transaction, actorId, "moderate-delete", "review", id);
      await transaction.review.delete({ where: { id } });
      return true;
    });
  }

  getFeaturedBook() {
    return this.database.book.findFirst({
      where: { isFeatured: true },
      select: { id: true, title: true, slug: true, isFeatured: true },
    });
  }

  async setFeaturedBook(input: HomepageFeaturedBookInput, actorId: string) {
    return this.database.$transaction(async (transaction) => {
      if (
        input.bookId &&
        !(await transaction.book.findUnique({
          where: { id: input.bookId },
          select: { id: true },
        }))
      ) {
        return null;
      }
      await transaction.book.updateMany({
        where: { isFeatured: true },
        data: { isFeatured: false },
      });
      if (input.bookId) {
        await transaction.book.update({
          where: { id: input.bookId },
          data: { isFeatured: true },
        });
      }
      await this.audit(
        transaction,
        actorId,
        "set-featured",
        "homepage",
        input.bookId ?? "none",
      );
      return input.bookId
        ? transaction.book.findUnique({
            where: { id: input.bookId },
            select: { id: true, title: true, slug: true, isFeatured: true },
          })
        : null;
    });
  }

  private audit(
    transaction: Prisma.TransactionClient,
    actorId: string,
    action: string,
    entity: string,
    entityId: string,
    details?: object,
  ) {
    return transaction.adminAuditLog.create({
      data: {
        actorId,
        action,
        entity,
        entityId,
        details: details ? JSON.stringify(details) : undefined,
      },
    });
  }
}
