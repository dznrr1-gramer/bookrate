import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@bookrate/database";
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
import { ADMIN_REPOSITORY, type AdminRepository } from "./admin.repository";

type AdminActor = { id: string; role: "USER" | "ADMIN" };

@Injectable()
export class AdminService {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly repository: AdminRepository,
  ) {}

  getSummary() {
    return this.repository.getSummary();
  }

  listBooks() {
    return this.repository.listBooks();
  }

  async createBook(actor: AdminActor, input: BookCreateInput) {
    return this.unique(() => this.repository.createBook(input, actor.id));
  }

  async updateBook(actor: AdminActor, id: string, input: BookUpdateInput) {
    const book = await this.unique(() =>
      this.repository.updateBook(id, input, actor.id),
    );
    if (!book) throw this.notFound("BOOK_NOT_FOUND", "Book not found.");
    return book;
  }

  async deleteBook(actor: AdminActor, id: string) {
    if (!(await this.repository.deleteBook(id, actor.id))) {
      throw this.notFound("BOOK_NOT_FOUND", "Book not found.");
    }
    return { success: true as const };
  }

  listAuthors() {
    return this.repository.listAuthors();
  }

  createAuthor(actor: AdminActor, input: AuthorCreateInput) {
    return this.unique(() => this.repository.createAuthor(input, actor.id));
  }

  async updateAuthor(actor: AdminActor, id: string, input: AuthorUpdateInput) {
    const author = await this.unique(() =>
      this.repository.updateAuthor(id, input, actor.id),
    );
    if (!author) throw this.notFound("AUTHOR_NOT_FOUND", "Author not found.");
    return author;
  }

  async deleteAuthor(actor: AdminActor, id: string) {
    if (!(await this.repository.deleteAuthor(id, actor.id))) {
      throw this.notFound("AUTHOR_NOT_FOUND", "Author not found.");
    }
    return { success: true as const };
  }

  listPublishers() {
    return this.repository.listPublishers();
  }

  createPublisher(actor: AdminActor, input: PublisherCreateInput) {
    return this.unique(() => this.repository.createPublisher(input, actor.id));
  }

  async updatePublisher(
    actor: AdminActor,
    id: string,
    input: PublisherUpdateInput,
  ) {
    const publisher = await this.unique(() =>
      this.repository.updatePublisher(id, input, actor.id),
    );
    if (!publisher) {
      throw this.notFound("PUBLISHER_NOT_FOUND", "Publisher not found.");
    }
    return publisher;
  }

  async deletePublisher(actor: AdminActor, id: string) {
    if (!(await this.repository.deletePublisher(id, actor.id))) {
      throw this.notFound("PUBLISHER_NOT_FOUND", "Publisher not found.");
    }
    return { success: true as const };
  }

  listCategories() {
    return this.repository.listCategories();
  }

  createCategory(actor: AdminActor, input: CategoryCreateInput) {
    return this.unique(() => this.repository.createCategory(input, actor.id));
  }

  async updateCategory(
    actor: AdminActor,
    id: string,
    input: CategoryUpdateInput,
  ) {
    const category = await this.unique(() =>
      this.repository.updateCategory(id, input, actor.id),
    );
    if (!category) {
      throw this.notFound("CATEGORY_NOT_FOUND", "Category not found.");
    }
    return category;
  }

  async deleteCategory(actor: AdminActor, id: string) {
    if (!(await this.repository.deleteCategory(id, actor.id))) {
      throw this.notFound("CATEGORY_NOT_FOUND", "Category not found.");
    }
    return { success: true as const };
  }

  listGenres() {
    return this.repository.listGenres();
  }

  createGenre(actor: AdminActor, input: GenreCreateInput) {
    return this.unique(() => this.repository.createGenre(input, actor.id));
  }

  async updateGenre(actor: AdminActor, id: string, input: GenreUpdateInput) {
    const genre = await this.unique(() =>
      this.repository.updateGenre(id, input, actor.id),
    );
    if (!genre) throw this.notFound("GENRE_NOT_FOUND", "Genre not found.");
    return genre;
  }

  async deleteGenre(actor: AdminActor, id: string) {
    if (!(await this.repository.deleteGenre(id, actor.id))) {
      throw this.notFound("GENRE_NOT_FOUND", "Genre not found.");
    }
    return { success: true as const };
  }

  listUsers() {
    return this.repository.listUsers();
  }

  async updateUser(actor: AdminActor, id: string, input: AdminUserUpdateInput) {
    if (
      id === actor.id &&
      (input.role === "USER" || input.isSuspended === true)
    ) {
      throw new ForbiddenException({
        code: "SELF_ADMIN_LOCKOUT",
        message: "You cannot remove your own admin access or suspend yourself.",
      });
    }
    const user = await this.repository.updateUser(id, input, actor.id);
    if (!user) throw this.notFound("USER_NOT_FOUND", "User not found.");
    return user;
  }

  listReviews() {
    return this.repository.listReviews();
  }

  async deleteReview(actor: AdminActor, id: string) {
    if (!(await this.repository.deleteReview(id, actor.id))) {
      throw this.notFound("REVIEW_NOT_FOUND", "Review not found.");
    }
    return { success: true as const };
  }

  getFeaturedBook() {
    return this.repository.getFeaturedBook();
  }

  async setFeaturedBook(actor: AdminActor, input: HomepageFeaturedBookInput) {
    const book = await this.repository.setFeaturedBook(input, actor.id);
    if (input.bookId && !book) {
      throw this.notFound("BOOK_NOT_FOUND", "Book not found.");
    }
    return { featuredBook: book };
  }

  private async unique<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          code: "ADMIN_DUPLICATE_VALUE",
          message: "A record with the same unique value already exists.",
        });
      }
      throw error;
    }
  }

  private notFound(code: string, message: string) {
    return new NotFoundException({ code, message });
  }
}
