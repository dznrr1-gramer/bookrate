import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
  idSchema,
  readingListInputSchema,
  readingListQuerySchema,
  readingStatusUpdateSchema,
  type ReadingListInput,
  type ReadingListQuery,
  type ReadingStatusUpdateInput,
} from "@bookrate/validators";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { ReadingListService } from "./reading-list.service";

interface AuthenticatedRequest extends Request {
  user: { id: string; role: "USER" | "ADMIN" };
}

@ApiTags("reading-list")
@Controller("reading-list")
@UseGuards(JwtAuthGuard)
export class ReadingListController {
  constructor(private readonly readingList: ReadingListService) {}

  @Get()
  @ApiOperation({ summary: "List the active user's books by reading status" })
  list(
    @Query(new ZodValidationPipe(readingListQuerySchema))
    query: ReadingListQuery,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.readingList.list(request.user.id, query.status);
  }

  @Get("books/:bookId")
  @ApiOperation({ summary: "Get the active user's status for a specific book" })
  getForBook(
    @Param("bookId", new ZodValidationPipe(idSchema)) bookId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.readingList.getForBook(request.user.id, bookId);
  }

  @Post()
  @ApiOperation({ summary: "Add a book to the active user's reading list" })
  add(
    @Body(new ZodValidationPipe(readingListInputSchema))
    input: ReadingListInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.readingList.add(request.user, input);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update the status of an owned reading list entry" })
  update(
    @Param("id", new ZodValidationPipe(idSchema)) entryId: string,
    @Body(new ZodValidationPipe(readingStatusUpdateSchema))
    input: ReadingStatusUpdateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.readingList.update(request.user, entryId, input.status);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Remove an owned reading list entry" })
  remove(
    @Param("id", new ZodValidationPipe(idSchema)) entryId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.readingList.remove(request.user, entryId);
  }
}
