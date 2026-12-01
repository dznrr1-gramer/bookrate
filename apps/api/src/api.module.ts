import { Module, type DynamicModule } from "@nestjs/common";
import { AuthenticationModule } from "./auth/authentication.module";
import { HealthController } from "./health/health.controller";
import { ValidationController } from "./validation/validation.controller";
import { prisma } from "@bookrate/database";
import { PRISMA_CLIENT } from "./auth/auth.tokens";
import { HomepageController } from "./homepage/homepage.controller";
import {
  HOMEPAGE_REPOSITORY,
  PrismaHomepageRepository,
} from "./homepage/homepage.repository";
import { HomepageService } from "./homepage/homepage.service";
import { CatalogController } from "./catalog/catalog.controller";
import {
  CATALOG_REPOSITORY,
  PrismaCatalogRepository,
} from "./catalog/catalog.repository";
import { CatalogService } from "./catalog/catalog.service";
import { BookDetailController } from "./book-detail/book-detail.controller";
import {
  BOOK_DETAIL_REPOSITORY,
  PrismaBookDetailRepository,
} from "./book-detail/book-detail.repository";
import { BookDetailService } from "./book-detail/book-detail.service";
import { PublicProfileController } from "./public-profiles/public-profile.controller";
import {
  PUBLIC_PROFILE_REPOSITORY,
  PrismaPublicProfileRepository,
} from "./public-profiles/public-profile.repository";
import { PublicProfileService } from "./public-profiles/public-profile.service";
import {
  USER_DASHBOARD_REPOSITORY,
  PrismaUserDashboardRepository,
} from "./user-dashboard/user-dashboard.repository";
import { UserDashboardController } from "./user-dashboard/user-dashboard.controller";
import { UserDashboardService } from "./user-dashboard/user-dashboard.service";
import { ReviewsController } from "./reviews/reviews.controller";
import {
  REVIEW_REPOSITORY,
  PrismaReviewRepository,
} from "./reviews/reviews.repository";
import { ReviewsService } from "./reviews/reviews.service";
import { ReadingListController } from "./reading-list/reading-list.controller";
import {
  READING_LIST_REPOSITORY,
  PrismaReadingListRepository,
} from "./reading-list/reading-list.repository";
import { ReadingListService } from "./reading-list/reading-list.service";
import { FavoritesController } from "./favorites/favorites.controller";
import {
  FAVORITES_REPOSITORY,
  PrismaFavoritesRepository,
} from "./favorites/favorites.repository";
import { FavoritesService } from "./favorites/favorites.service";
import { AdminController } from "./admin/admin.controller";
import {
  ADMIN_REPOSITORY,
  PrismaAdminRepository,
} from "./admin/admin.repository";
import { AdminService } from "./admin/admin.service";
import { GoogleBooksController } from "./google-books/google-books.controller";
import {
  GOOGLE_BOOKS_API_KEY,
  GoogleBooksApiProvider,
} from "./google-books/google-books.provider";
import {
  GOOGLE_BOOKS_REPOSITORY,
  PrismaGoogleBooksRepository,
} from "./google-books/google-books.repository";
import { GoogleBooksService } from "./google-books/google-books.service";
import { GOOGLE_BOOKS_PROVIDER } from "./google-books/google-books.tokens";
import { OpenLibraryController } from "./open-library/open-library.controller";
import {
  OPEN_LIBRARY_CONTACT,
  OpenLibraryApiProvider,
} from "./open-library/open-library.provider";
import {
  OPEN_LIBRARY_PROVIDER,
  OPEN_LIBRARY_REPOSITORY,
} from "./open-library/open-library.tokens";
import { PrismaOpenLibraryRepository } from "./open-library/open-library.repository";
import { OpenLibraryService } from "./open-library/open-library.service";

@Module({})
export class ApiModule {
  static register(options: {
    isProduction: boolean;
    jwtSecret: string;
    webOrigin: string;
    googleBooksApiKey?: string;
    openLibraryContact?: string;
  }): DynamicModule {
    return {
      module: ApiModule,
      imports: [
        AuthenticationModule.register({
          isProduction: options.isProduction,
          jwtSecret: options.jwtSecret,
          webOrigin: options.webOrigin,
        }),
      ],
      controllers: [
        HealthController,
        HomepageController,
        CatalogController,
        BookDetailController,
        PublicProfileController,
        UserDashboardController,
        ReviewsController,
        ReadingListController,
        FavoritesController,
        AdminController,
        GoogleBooksController,
        OpenLibraryController,
        ...(!options.isProduction ? [ValidationController] : []),
      ],
      providers: [
        { provide: PRISMA_CLIENT, useValue: prisma },
        {
          provide: HOMEPAGE_REPOSITORY,
          useClass: PrismaHomepageRepository,
        },
        { provide: CATALOG_REPOSITORY, useClass: PrismaCatalogRepository },
        {
          provide: BOOK_DETAIL_REPOSITORY,
          useClass: PrismaBookDetailRepository,
        },
        {
          provide: PUBLIC_PROFILE_REPOSITORY,
          useClass: PrismaPublicProfileRepository,
        },
        {
          provide: USER_DASHBOARD_REPOSITORY,
          useClass: PrismaUserDashboardRepository,
        },
        { provide: REVIEW_REPOSITORY, useClass: PrismaReviewRepository },
        {
          provide: READING_LIST_REPOSITORY,
          useClass: PrismaReadingListRepository,
        },
        { provide: FAVORITES_REPOSITORY, useClass: PrismaFavoritesRepository },
        { provide: ADMIN_REPOSITORY, useClass: PrismaAdminRepository },
        {
          provide: GOOGLE_BOOKS_API_KEY,
          useValue: options.googleBooksApiKey,
        },
        {
          provide: GOOGLE_BOOKS_PROVIDER,
          useClass: GoogleBooksApiProvider,
        },
        {
          provide: GOOGLE_BOOKS_REPOSITORY,
          useClass: PrismaGoogleBooksRepository,
        },
        {
          provide: OPEN_LIBRARY_CONTACT,
          useValue: options.openLibraryContact,
        },
        {
          provide: OPEN_LIBRARY_PROVIDER,
          useClass: OpenLibraryApiProvider,
        },
        {
          provide: OPEN_LIBRARY_REPOSITORY,
          useClass: PrismaOpenLibraryRepository,
        },
        HomepageService,
        CatalogService,
        BookDetailService,
        PublicProfileService,
        UserDashboardService,
        ReviewsService,
        ReadingListService,
        FavoritesService,
        AdminService,
        GoogleBooksService,
        OpenLibraryService,
      ],
    };
  }
}
