import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { UserDashboardData, UserProfileData } from "@bookrate/types";
import {
  USER_DASHBOARD_REPOSITORY,
  type UserDashboardRepository,
} from "./user-dashboard.repository";

@Injectable()
export class UserDashboardService {
  constructor(
    @Inject(USER_DASHBOARD_REPOSITORY)
    private readonly repository: UserDashboardRepository,
  ) {}

  async getProfile(userId: string): Promise<UserProfileData> {
    const profile = await this.repository.getProfile(userId);
    if (!profile) {
      throw new NotFoundException({
        code: "USER_NOT_FOUND",
        message: "User not found.",
      });
    }

    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      image: profile.image,
      bio: profile.bio,
      joinedAt: profile.joinedAt.toISOString(),
    };
  }

  async updateProfile(
    userId: string,
    input: { name?: string; bio?: string | null; image?: string | null },
  ): Promise<UserProfileData> {
    const profile = await this.repository.updateProfile(userId, input);
    if (!profile) {
      throw new NotFoundException({
        code: "USER_NOT_FOUND",
        message: "User not found.",
      });
    }

    return {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      image: profile.image,
      bio: profile.bio,
      joinedAt: profile.joinedAt.toISOString(),
    };
  }

  async getDashboard(userId: string): Promise<UserDashboardData> {
    const dashboard = await this.repository.getDashboard(userId);
    if (!dashboard) {
      throw new NotFoundException({
        code: "USER_NOT_FOUND",
        message: "User not found.",
      });
    }

    return dashboard;
  }
}
