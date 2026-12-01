import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  idSchema,
  reviewQuerySchema,
  type ReviewQuery,
} from "@bookrate/validators";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { PublicProfileService } from "./public-profile.service";

@ApiTags("public-profiles")
@Controller("users")
export class PublicProfileController {
  constructor(private readonly profiles: PublicProfileService) {}

  @Get(":id")
  @ApiOperation({
    summary: "Get a public reader profile and their public reviews",
  })
  getPublicProfile(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Query(new ZodValidationPipe(reviewQuerySchema))
    query: ReviewQuery,
  ) {
    return this.profiles.getPublicProfile(id, query);
  }
}
