import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
  adminUserUpdateSchema,
  authorCreateSchema,
  authorUpdateSchema,
  bookCreateSchema,
  bookUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  genreCreateSchema,
  genreUpdateSchema,
  homepageFeaturedBookSchema,
  idSchema,
  publisherCreateSchema,
  publisherUpdateSchema,
  type AdminUserUpdateInput,
  type AuthorCreateInput,
  type AuthorUpdateInput,
  type BookCreateInput,
  type BookUpdateInput,
  type CategoryCreateInput,
  type CategoryUpdateInput,
  type GenreCreateInput,
  type GenreUpdateInput,
  type HomepageFeaturedBookInput,
  type PublisherCreateInput,
  type PublisherUpdateInput,
} from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles } from "../auth/roles.decorator";
import { RolesGuard } from "../auth/roles.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { AdminService } from "./admin.service";

interface AdminRequest extends Request {
  user: { id: string; role: "USER" | "ADMIN" };
}

@ApiTags("admin")
@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("summary")
  @ApiOperation({ summary: "Get administrator platform summary" })
  getSummary() {
    return this.admin.getSummary();
  }

  @Get("books")
  listBooks() {
    return this.admin.listBooks();
  }

  @Post("books")
  createBook(
    @Body(new ZodValidationPipe(bookCreateSchema)) input: BookCreateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.createBook(request.user, input);
  }

  @Patch("books/:id")
  updateBook(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(bookUpdateSchema)) input: BookUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updateBook(request.user, id, input);
  }

  @Delete("books/:id")
  deleteBook(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deleteBook(request.user, id);
  }

  @Get("authors")
  listAuthors() {
    return this.admin.listAuthors();
  }

  @Post("authors")
  createAuthor(
    @Body(new ZodValidationPipe(authorCreateSchema)) input: AuthorCreateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.createAuthor(request.user, input);
  }

  @Patch("authors/:id")
  updateAuthor(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(authorUpdateSchema)) input: AuthorUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updateAuthor(request.user, id, input);
  }

  @Delete("authors/:id")
  deleteAuthor(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deleteAuthor(request.user, id);
  }

  @Get("publishers")
  listPublishers() {
    return this.admin.listPublishers();
  }

  @Post("publishers")
  createPublisher(
    @Body(new ZodValidationPipe(publisherCreateSchema))
    input: PublisherCreateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.createPublisher(request.user, input);
  }

  @Patch("publishers/:id")
  updatePublisher(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(publisherUpdateSchema))
    input: PublisherUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updatePublisher(request.user, id, input);
  }

  @Delete("publishers/:id")
  deletePublisher(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deletePublisher(request.user, id);
  }

  @Get("categories")
  listCategories() {
    return this.admin.listCategories();
  }

  @Post("categories")
  createCategory(
    @Body(new ZodValidationPipe(categoryCreateSchema))
    input: CategoryCreateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.createCategory(request.user, input);
  }

  @Patch("categories/:id")
  updateCategory(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(categoryUpdateSchema))
    input: CategoryUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updateCategory(request.user, id, input);
  }

  @Delete("categories/:id")
  deleteCategory(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deleteCategory(request.user, id);
  }

  @Get("genres")
  listGenres() {
    return this.admin.listGenres();
  }

  @Post("genres")
  createGenre(
    @Body(new ZodValidationPipe(genreCreateSchema)) input: GenreCreateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.createGenre(request.user, input);
  }

  @Patch("genres/:id")
  updateGenre(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(genreUpdateSchema)) input: GenreUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updateGenre(request.user, id, input);
  }

  @Delete("genres/:id")
  deleteGenre(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deleteGenre(request.user, id);
  }

  @Get("users")
  listUsers() {
    return this.admin.listUsers();
  }

  @Patch("users/:id")
  updateUser(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Body(new ZodValidationPipe(adminUserUpdateSchema))
    input: AdminUserUpdateInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.updateUser(request.user, id, input);
  }

  @Get("reviews")
  listReviews() {
    return this.admin.listReviews();
  }

  @Delete("reviews/:id")
  deleteReview(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AdminRequest,
  ) {
    return this.admin.deleteReview(request.user, id);
  }

  @Get("homepage/featured")
  getFeaturedBook() {
    return this.admin.getFeaturedBook();
  }

  @Patch("homepage/featured")
  @ApiOperation({ summary: "Set or clear the featured homepage book" })
  setFeaturedBook(
    @Body(new ZodValidationPipe(homepageFeaturedBookSchema))
    input: HomepageFeaturedBookInput,
    @Req() request: AdminRequest,
  ) {
    return this.admin.setFeaturedBook(request.user, input);
  }
}
