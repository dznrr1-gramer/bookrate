import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  openLibraryImportSchema,
  openLibrarySearchQuerySchema,
  type OpenLibraryImportInput,
  type OpenLibrarySearchQuery,
} from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { OpenLibraryService } from "./open-library.service";

@ApiTags("open-library")
@Controller("open-library")
export class OpenLibraryController {
  constructor(private readonly openLibrary: OpenLibraryService) {}

  @Get("search")
  @ApiOperation({ summary: "Search the external Open Library catalog" })
  search(
    @Query(new ZodValidationPipe(openLibrarySearchQuerySchema))
    query: OpenLibrarySearchQuery,
  ) {
    return this.openLibrary.search(query.q, query.page, query.pageSize);
  }

  @Post("import")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Import an Open Library work into the catalog" })
  import(
    @Body(new ZodValidationPipe(openLibraryImportSchema))
    input: OpenLibraryImportInput,
  ) {
    return this.openLibrary.import(input.workId);
  }
}
