import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  googleBooksImportSchema,
  googleBooksSearchQuerySchema,
  type GoogleBooksImportInput,
  type GoogleBooksSearchQuery,
} from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { GoogleBooksService } from "./google-books.service";

@ApiTags("google-books")
@Controller("google-books")
export class GoogleBooksController {
  constructor(private readonly googleBooks: GoogleBooksService) {}

  @Get("search")
  @ApiOperation({ summary: "Search the external Google Books catalog" })
  search(
    @Query(new ZodValidationPipe(googleBooksSearchQuerySchema))
    query: GoogleBooksSearchQuery,
  ) {
    return this.googleBooks.search(query.q, query.page, query.pageSize);
  }

  @Post("import")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Import a Google Books volume into the catalog" })
  import(
    @Body(new ZodValidationPipe(googleBooksImportSchema))
    input: GoogleBooksImportInput,
  ) {
    return this.googleBooks.import(input.volumeId);
  }
}
