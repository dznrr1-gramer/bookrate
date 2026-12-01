import { describe, expect, test } from "bun:test";
import type { PrismaClient } from "@bookrate/database";
import { PrismaAdminRepository } from "./admin.repository";

describe("PrismaAdminRepository", () => {
  test("sets a single featured book and records the change in the same transaction", async () => {
    const calls: unknown[] = [];
    const transaction = {
      book: {
        findUnique: async () => ({
          id: "book-2",
          title: "Book Two",
          slug: "book-two",
          isFeatured: true,
        }),
        updateMany: async (args: unknown) => {
          calls.push(["clear", args]);
          return { count: 1 };
        },
        update: async (args: unknown) => {
          calls.push(["set", args]);
          return {};
        },
      },
      adminAuditLog: {
        create: async (args: unknown) => {
          calls.push(["audit", args]);
          return {};
        },
      },
    };
    const database = {
      $transaction: async <T>(operation: (tx: typeof transaction) => Promise<T>) =>
        operation(transaction),
    };
    const repository = new PrismaAdminRepository(
      database as unknown as PrismaClient,
    );

    await expect(
      repository.setFeaturedBook({ bookId: "book-2" }, "admin-1"),
    ).resolves.toMatchObject({ id: "book-2", isFeatured: true });

    expect(calls).toEqual([
      ["clear", { where: { isFeatured: true }, data: { isFeatured: false } }],
      [
        "set",
        {
          where: { id: "book-2" },
          data: { isFeatured: true },
        },
      ],
      [
        "audit",
        {
          data: {
            actorId: "admin-1",
            action: "set-featured",
            entity: "homepage",
            entityId: "book-2",
          },
        },
      ],
    ]);
  });
});
