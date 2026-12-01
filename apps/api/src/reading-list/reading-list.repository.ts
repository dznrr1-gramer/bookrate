import { Inject, Injectable } from "@nestjs/common";
import type { PrismaClient } from "@bookrate/database";
import type { ReadingStatus, UserReadingListEntry } from "@bookrate/types";
import { PRISMA_CLIENT } from "../auth/auth.tokens";

export const READING_LIST_REPOSITORY = Symbol("READING_LIST_REPOSITORY");

export interface ReadingListRepository {
  bookExists(bookId: string): Promise<boolean>;
  list(userId: string, status?: ReadingStatus): Promise<UserReadingListEntry[]>;
  findByUserAndBook(
    userId: string,
    bookId: string,
  ): Promise<UserReadingListEntry | null>;
  findEntry(id: string): Promise<{ id: string; userId: string } | null>;
  createEntry(
    userId: string,
    bookId: string,
    status: ReadingStatus,
  ): Promise<UserReadingListEntry>;
  updateEntry(
    id: string,
    userId: string,
    status: ReadingStatus,
  ): Promise<UserReadingListEntry | null>;
  deleteEntry(id: string, userId: string): Promise<boolean>;
}

const entrySelect = {
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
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

function toEntry(entry: {
  id: string;
  status: ReadingStatus;
  createdAt: Date;
  updatedAt: Date;
  book: {
    id: string;
    slug: string;
    title: string;
    coverImage: string | null;
    publishedYear: number | null;
    authors: { name: string }[];
  };
}): UserReadingListEntry {
  return {
    id: entry.id,
    status: entry.status,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    book: {
      id: entry.book.id,
      slug: entry.book.slug,
      title: entry.book.title,
      coverImage: entry.book.coverImage,
      publishedYear: entry.book.publishedYear,
      authors: entry.book.authors.map(({ name }) => name),
    },
  };
}

@Injectable()
export class PrismaReadingListRepository implements ReadingListRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly database: PrismaClient) {}

  async bookExists(bookId: string): Promise<boolean> {
    const book = await this.database.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    return book !== null;
  }

  async list(userId: string, status?: ReadingStatus) {
    const entries = await this.database.readingList.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      select: entrySelect,
    });
    return entries.map(toEntry);
  }

  async findByUserAndBook(userId: string, bookId: string) {
    const entry = await this.database.readingList.findUnique({
      where: { userId_bookId: { userId, bookId } },
      select: entrySelect,
    });
    return entry ? toEntry(entry) : null;
  }

  async findEntry(id: string) {
    return this.database.readingList.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
  }

  async createEntry(userId: string, bookId: string, status: ReadingStatus) {
    const entry = await this.database.readingList.create({
      data: { userId, bookId, status },
      select: entrySelect,
    });
    return toEntry(entry);
  }

  async updateEntry(id: string, userId: string, status: ReadingStatus) {
    const result = await this.database.readingList.updateMany({
      where: { id, userId },
      data: { status },
    });
    if (result.count === 0) {
      return null;
    }

    const entry = await this.database.readingList.findUnique({
      where: { id },
      select: entrySelect,
    });
    return entry ? toEntry(entry) : null;
  }

  async deleteEntry(id: string, userId: string): Promise<boolean> {
    const result = await this.database.readingList.deleteMany({
      where: { id, userId },
    });
    return result.count > 0;
  }
}
