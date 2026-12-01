import { describe, expect, test } from "bun:test";
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import { ReadingListService } from "./reading-list.service";
import type { ReadingListRepository } from "./reading-list.repository";
import type { UserReadingListEntry } from "@bookrate/types";

const entry: UserReadingListEntry = {
  id: "entry-1",
  status: "WANT_TO_READ",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  book: {
    id: "book-1",
    slug: "book-one",
    title: "Book One",
    coverImage: null,
    publishedYear: 2020,
    authors: ["Author One"],
  },
};

function createRepository(
  overrides: Partial<ReadingListRepository> = {},
): ReadingListRepository {
  return {
    bookExists: async () => true,
    list: async (_userId, status) =>
      status ? [{ ...entry, status }] : [entry],
    findByUserAndBook: async () => entry,
    findEntry: async () => ({ id: entry.id, userId: "reader-1" }),
    createEntry: async (_userId, _bookId, status) => ({ ...entry, status }),
    updateEntry: async (_id, _userId, status) => ({ ...entry, status }),
    deleteEntry: async () => true,
    ...overrides,
  };
}

describe("ReadingListService", () => {
  test("filters by status and supports every reading status transition", async () => {
    const seenStatuses: string[] = [];
    const service = new ReadingListService(
      createRepository({
        updateEntry: async (_id, _userId, status) => {
          seenStatuses.push(status);
          return { ...entry, status };
        },
      }),
    );

    await expect(service.list("reader-1", "READ")).resolves.toMatchObject([
      { status: "READ" },
    ]);
    for (const status of [
      "WANT_TO_READ",
      "CURRENTLY_READING",
      "READ",
    ] as const) {
      await expect(
        service.update({ id: "reader-1", role: "USER" }, "entry-1", status),
      ).resolves.toMatchObject({ status });
    }
    expect(seenStatuses).toEqual(["WANT_TO_READ", "CURRENTLY_READING", "READ"]);
  });

  test("rejects unknown books and duplicate entries", async () => {
    const missingBookService = new ReadingListService(
      createRepository({ bookExists: async () => false }),
    );
    await expect(
      missingBookService.add(
        { id: "reader-1" },
        { bookId: "book-1", status: "WANT_TO_READ" },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const duplicateService = new ReadingListService(
      createRepository({
        createEntry: async () => {
          throw new Prisma.PrismaClientKnownRequestError("duplicate", {
            code: "P2002",
            clientVersion: "test",
            meta: { target: ["userId", "bookId"] },
          });
        },
      }),
    );
    await expect(
      duplicateService.add(
        { id: "reader-1" },
        { bookId: "book-1", status: "READ" },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  test("prevents cross-owner status changes and deletion", async () => {
    const service = new ReadingListService(
      createRepository({
        findEntry: async () => ({ id: "entry-1", userId: "reader-1" }),
      }),
    );

    await expect(
      service.update({ id: "reader-2", role: "USER" }, "entry-1", "READ"),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.remove({ id: "reader-2", role: "USER" }, "entry-1"),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
