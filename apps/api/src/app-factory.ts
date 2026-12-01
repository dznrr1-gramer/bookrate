import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { randomBytes } from "node:crypto";
import type { ServerEnv } from "@bookrate/config/env";
import { ApiModule } from "./api.module";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";

type ApiApplicationOptions = { logger?: boolean; isProduction?: boolean };

function isProduction(options: ApiApplicationOptions) {
  return options.isProduction ?? process.env.NODE_ENV === "production";
}

export function createApiModule(
  config: ServerEnv,
  options: ApiApplicationOptions = {},
) {
  const production = isProduction(options);
  if (production && !config.AUTH_JWT_SECRET) {
    throw new Error("AUTH_JWT_SECRET is required in production.");
  }
  const jwtSecret =
    config.AUTH_JWT_SECRET ?? randomBytes(32).toString("base64url");
  return ApiModule.register({
    isProduction: production,
    jwtSecret,
    webOrigin: config.WEB_ORIGIN,
    googleBooksApiKey: config.GOOGLE_BOOKS_API_KEY,
    openLibraryContact: config.OPEN_LIBRARY_CONTACT,
  });
}

export function configureApiApplication<T extends INestApplication>(
  app: T,
  config: ServerEnv,
  options: ApiApplicationOptions = {},
): T {
  const production = isProduction(options);
  app.setGlobalPrefix("api/v1");
  const allowedOrigins = new Set([
    config.WEB_ORIGIN,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, allow?: boolean) => void,
    ) => {
      callback(null, !origin || allowedOrigins.has(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  });
  app.useGlobalFilters(new ApiExceptionFilter());

  if (!production) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("BookRate API")
        .setDescription("Versioned REST API for the BookRate application.")
        .setVersion("1.0")
        .build(),
    );
    SwaggerModule.setup("api/v1/docs", app, document, {
      jsonDocumentUrl: "api/v1/docs/openapi.json",
    });
  }

  return app;
}

export async function createApiApplication(
  config: ServerEnv,
  options: ApiApplicationOptions = {},
) {
  const app = await NestFactory.create(createApiModule(config, options), {
    logger: options.logger === false ? false : undefined,
  });
  return configureApiApplication(app, config, options);
}
