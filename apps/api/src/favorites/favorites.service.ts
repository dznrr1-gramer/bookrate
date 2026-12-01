import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  FAVORITES_REPOSITORY,
  type FavoritesRepository,
} from "./favorites.repository";

@Injectable()
export class FavoritesService {
  constructor(
    @Inject(FAVORITES_REPOSITORY)
    private readonly repository: FavoritesRepository,
  ) {}

  list(userId: string) {
    return this.repository.list(userId);
  }

  isFavorite(userId: string, bookId: string) {
    return this.repository.isFavorite(userId, bookId);
  }

  async add(userId: string, bookId: string) {
    if (!(await this.repository.bookExists(bookId))) {
      throw new NotFoundException({
        code: "BOOK_NOT_FOUND",
        message: "Book not found.",
      });
    }
    return this.repository.add(userId, bookId);
  }

  async remove(userId: string, bookId: string) {
    if (!(await this.repository.bookExists(bookId))) {
      throw new NotFoundException({
        code: "BOOK_NOT_FOUND",
        message: "Book not found.",
      });
    }
    await this.repository.remove(userId, bookId);
    return { success: true as const };
  }
}
