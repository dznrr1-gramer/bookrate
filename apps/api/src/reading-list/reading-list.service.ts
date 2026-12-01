import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
import type { ReadingStatus, UserReadingListEntry } from "@bookrate/types";
import type { ReadingListInput } from "@bookrate/validators";
import { assertUserAccess } from "../auth/authorization";
import {
  READING_LIST_REPOSITORY,
  type ReadingListRepository,
} from "./reading-list.repository";

@Injectable()
export class ReadingListService {
  constructor(
    @Inject(READING_LIST_REPOSITORY)
    private readonly repository: ReadingListRepository,
  ) {}

  list(
    userId: string,
    status?: ReadingStatus,
  ): Promise<UserReadingListEntry[]> {
    return this.repository.list(userId, status);
  }

  getForBook(userId: string, bookId: string) {
    return this.repository.findByUserAndBook(userId, bookId);
  }

  async add(actor: { id: string }, input: ReadingListInput) {
    if (!(await this.repository.bookExists(input.bookId))) {
      throw new NotFoundException({
        code: "BOOK_NOT_FOUND",
        message: "Book not found.",
      });
    }

    try {
      return await this.repository.createEntry(
        actor.id,
        input.bookId,
        input.status,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "READING_LIST_ENTRY_EXISTS",
          message: "This book is already in your reading list.",
        });
      }
      throw error;
    }
  }

  async update(
    actor: { id: string; role: "USER" | "ADMIN" },
    entryId: string,
    status: ReadingStatus,
  ) {
    const entry = await this.repository.findEntry(entryId);
    if (!entry) {
      throw this.notFound();
    }
    assertUserAccess(actor, entry.userId);

    const updated = await this.repository.updateEntry(
      entryId,
      actor.id,
      status,
    );
    if (!updated) {
      throw this.notFound();
    }
    return updated;
  }

  async remove(actor: { id: string; role: "USER" | "ADMIN" }, entryId: string) {
    const entry = await this.repository.findEntry(entryId);
    if (!entry) {
      throw this.notFound();
    }
    assertUserAccess(actor, entry.userId);

    if (!(await this.repository.deleteEntry(entryId, actor.id))) {
      throw this.notFound();
    }
    return { success: true as const };
  }

  private notFound() {
    return new NotFoundException({
      code: "READING_LIST_ENTRY_NOT_FOUND",
      message: "Reading list entry not found.",
    });
  }
}
