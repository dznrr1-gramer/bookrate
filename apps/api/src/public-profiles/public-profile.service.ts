import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { PublicProfileData } from "@bookrate/types";
import type { ReviewQuery } from "@bookrate/validators";
import {
  PUBLIC_PROFILE_REPOSITORY,
  type PublicProfileRepository,
} from "./public-profile.repository";

@Injectable()
export class PublicProfileService {
  constructor(
    @Inject(PUBLIC_PROFILE_REPOSITORY)
    private readonly repository: PublicProfileRepository,
  ) {}

  async getPublicProfile(
    id: string,
    query: ReviewQuery,
  ): Promise<PublicProfileData> {
    const profile = await this.repository.getPublicProfile(id, query);
    if (!profile) {
      throw new NotFoundException({
        code: "PROFILE_NOT_FOUND",
        message: "Public profile not found.",
      });
    }

    return profile;
  }
}
