import {
  ForbiddenException,
  Inject,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import { AUTH_COOKIE_CONFIG } from "./auth.tokens";

interface AuthCookieConfig {
  webOrigin: string;
}

const LOCAL_WEB_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

@Injectable()
export class OriginGuard implements CanActivate {
  constructor(
    @Inject(AUTH_COOKIE_CONFIG) private readonly config: AuthCookieConfig,
  ) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const origin = request.headers.origin;
    const allowedOrigins = new Set([
      this.config.webOrigin,
      ...LOCAL_WEB_ORIGINS,
    ]);

    if (origin && allowedOrigins.has(origin)) {
      return true;
    }

    throw new ForbiddenException({
      code: "CSRF_ORIGIN_FORBIDDEN",
      message: "Request origin is not allowed.",
    });
  }
}
