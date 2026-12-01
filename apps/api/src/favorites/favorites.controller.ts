import {
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import { idSchema } from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { FavoritesService } from "./favorites.service";

interface AuthenticatedRequest extends Request {
  user: { id: string };
}

@ApiTags("favorites")
@Controller("favorites")
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  @ApiOperation({ summary: "List the active user's favorite books" })
  list(@Req() request: AuthenticatedRequest) {
    return this.favorites.list(request.user.id);
  }

  @Get("books/:bookId")
  @ApiOperation({ summary: "Check whether a book is a favorite" })
  isFavorite(
    @Param("bookId", new ZodValidationPipe(idSchema)) bookId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.favorites.isFavorite(request.user.id, bookId);
  }

  @Put(":bookId")
  @ApiOperation({ summary: "Add a book to favorites idempotently" })
  add(
    @Param("bookId", new ZodValidationPipe(idSchema)) bookId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.favorites.add(request.user.id, bookId);
  }

  @Delete(":bookId")
  @ApiOperation({ summary: "Remove a book from the active user's favorites" })
  remove(
    @Param("bookId", new ZodValidationPipe(idSchema)) bookId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.favorites.remove(request.user.id, bookId);
  }
}
