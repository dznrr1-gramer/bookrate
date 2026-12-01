import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Request } from "express";
import {
  idSchema,
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@bookrate/validators";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UserDashboardService } from "./user-dashboard.service";

interface AuthenticatedRequest extends Request {
  user: { id: string; role: string };
}

@ApiTags("dashboard")
@Controller()
export class UserDashboardController {
  constructor(private readonly dashboard: UserDashboardService) {}

  @Get(["me", "users/me"])
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current authenticated user profile" })
  getCurrentUserProfile(@Req() request: AuthenticatedRequest) {
    return this.dashboard.getProfile(request.user.id);
  }

  @Patch(["me", "users/me"])
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Update the current authenticated user profile" })
  updateCurrentUserProfile(
    @Body(new ZodValidationPipe(profileUpdateSchema)) input: ProfileUpdateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dashboard.updateProfile(request.user.id, input);
  }

  @Get("dashboard")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current user dashboard" })
  getCurrentUserDashboard(@Req() request: AuthenticatedRequest) {
    return this.dashboard.getDashboard(request.user.id);
  }

  @Get("me/dashboard")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current user dashboard at the root me route" })
  getCurrentUserDashboardRootAlias(@Req() request: AuthenticatedRequest) {
    return this.dashboard.getDashboard(request.user.id);
  }

  @Get("users/dashboard")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current user dashboard at the users route" })
  getCurrentUserDashboardUsersAlias(@Req() request: AuthenticatedRequest) {
    return this.dashboard.getDashboard(request.user.id);
  }

  @Get("users/me/dashboard")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get the current user dashboard at the users route" })
  getCurrentUserDashboardAlias(@Req() request: AuthenticatedRequest) {
    return this.dashboard.getDashboard(request.user.id);
  }

  @Get("users/:id/dashboard")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get a dashboard for the current user only" })
  getUserDashboard(
    @Param("id", new ZodValidationPipe(idSchema)) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (id !== request.user.id) {
      throw new ForbiddenException({
        code: "FORBIDDEN",
        message: "You cannot access another user's dashboard.",
      });
    }

    return this.dashboard.getDashboard(id);
  }
}
