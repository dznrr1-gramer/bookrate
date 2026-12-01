export type ViewerRole = "GUEST" | "USER" | "ADMIN";

export type ReadingStatus = "WANT_TO_READ" | "CURRENTLY_READING" | "READ";

export type BookRating = 1 | 2 | 3 | 4 | 5;

export interface HomepageBook {
  id: string;
  slug: string;
  title: string;
  authors: string[];
  categories: string[];
  genres: string[];
  coverImage: string | null;
  publishedYear: number | null;
  rating: number | null;
  reviewCount: number;
}

export interface HomepageTaxonomy {
  name: string;
  slug: string;
  bookCount: number;
}

export interface HomepageReview {
  id: string;
  userId: string;
  rating: number;
  excerpt: string;
  createdAt: string;
  readerName: string;
  book: Pick<HomepageBook, "slug" | "title">;
}

export interface HomepageData {
  featuredBook: HomepageBook | null;
  popularBooks: HomepageBook[];
  highestRatedBooks: HomepageBook[];
  recentlyAddedBooks: HomepageBook[];
  recommendedBooks: HomepageBook[];
  categories: HomepageTaxonomy[];
  genres: HomepageTaxonomy[];
  recentReviews: HomepageReview[];
  stats: {
    books: number;
    readers: number;
    reviews: number;
  };
}

export interface CatalogData {
  items: HomepageBook[];
  categories: HomepageTaxonomy[];
  genres: HomepageTaxonomy[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface BookDetailTaxonomy {
  name: string;
  slug: string;
}

export interface BookDetailReview {
  id: string;
  userId: string;
  rating: number;
  content: string;
  createdAt: string;
  readerName: string;
  likeCount: number;
}

export interface PublicProfileReview {
  id: string;
  rating: number;
  content: string;
  createdAt: string;
  book: Pick<HomepageBook, "slug" | "title">;
}

export interface PublicProfileData {
  profile: {
    id: string;
    name: string;
    image: string | null;
    bio: string | null;
    joinedAt: string;
    reviewCount: number;
  };
  reviews: PublicProfileReview[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface UserDashboardFavorite {
  id: string;
  createdAt: string;
  book: {
    id: string;
    slug: string;
    title: string;
    coverImage: string | null;
    publishedYear: number | null;
    authors: string[];
  };
}

export interface UserReadingListEntry {
  id: string;
  status: ReadingStatus;
  createdAt: string;
  updatedAt: string;
  book: {
    id: string;
    slug: string;
    title: string;
    coverImage: string | null;
    publishedYear: number | null;
    authors: string[];
  };
}

export interface UserDashboardReview {
  id: string;
  rating: number;
  content: string;
  createdAt: string;
  likeCount: number;
  book: {
    slug: string;
    title: string;
  };
}

export interface UserDashboardActivity {
  id: string;
  type: "review" | "favorite" | "readingList";
  title: string;
  createdAt: string;
  book: {
    slug: string;
    title: string;
  };
  description: string;
  status?: ReadingStatus;
}

export interface UserProfileData {
  id: string;
  email: string | null;
  name: string;
  image: string | null;
  bio: string | null;
  joinedAt: string;
}

export interface UserDashboardData {
  profile: {
    id: string;
    name: string;
    image: string | null;
    bio: string | null;
    joinedAt: string;
  };
  stats: {
    booksRead: number;
    totalBooksRead: number;
    reviews: number;
    readingList: number;
    favorites: number;
    readingListByStatus: Record<ReadingStatus, number>;
  };
  completionTrend: Array<{ month: string; booksRead: number }>;
  recentFavorites: UserDashboardFavorite[];
  recentReviews: UserDashboardReview[];
  activities: UserDashboardActivity[];
}

export interface AdminSummary {
  books: number;
  users: number;
  suspendedUsers: number;
  reviews: number;
  reviewLikes: number;
}

export interface AdminBookData {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  isbn: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  language: string | null;
  coverImage: string | null;
  googleBooksVolumeId: string | null;
  isFeatured: boolean;
  publisher: { id: string; name: string } | null;
  authors: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  genres: Array<{ id: string; name: string; slug: string }>;
  _count: { reviews: number };
}

export interface AdminAuthorData {
  id: string;
  name: string;
  bio: string | null;
  _count: { books: number };
}

export interface AdminPublisherData {
  id: string;
  name: string;
  _count: { books: number };
}

export interface AdminTaxonomyData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count: { books: number };
}

export interface AdminUserData {
  id: string;
  name: string | null;
  email: string | null;
  role: Exclude<ViewerRole, "GUEST">;
  isSuspended: boolean;
  createdAt: string;
  _count: { reviews: number };
}

export interface AdminReviewData {
  id: string;
  rating: number;
  content: string;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null };
  book: { id: string; title: string; slug: string };
  _count: { likes: number };
}

export interface AdminFeaturedBookData {
  id: string;
  title: string;
  slug: string;
  isFeatured: boolean;
}

export interface ExternalBookMetadata {
  title: string;
  authors: string[];
  description: string | null;
  isbn: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  language: string | null;
  coverImage: string | null;
  publisher: string | null;
}

export interface GoogleBookSearchResult extends ExternalBookMetadata {
  volumeId: string;
}

export interface OpenLibrarySearchResult extends ExternalBookMetadata {
  workId: string;
}

export interface GoogleBookSearchResponse {
  items: GoogleBookSearchResult[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    hasNextPage: boolean;
  };
}

export interface OpenLibrarySearchResponse {
  items: OpenLibrarySearchResult[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    hasNextPage: boolean;
  };
}

export interface ImportedGoogleBook {
  id: string;
  title: string;
  slug: string;
  isbn: string | null;
  googleBooksVolumeId: string | null;
  imported: boolean;
}

export interface ImportedOpenLibraryBook {
  id: string;
  title: string;
  slug: string;
  isbn: string | null;
  openLibraryWorkId: string | null;
  imported: boolean;
}

export interface BookDetailData {
  book: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    isbn: string | null;
    publishedYear: number | null;
    pageCount: number | null;
    language: string | null;
    coverImage: string | null;
    authors: string[];
    publisher: string | null;
    categories: BookDetailTaxonomy[];
    genres: BookDetailTaxonomy[];
    rating: number | null;
    reviewCount: number;
  };
  reviews: BookDetailReview[];
  relatedBooks: HomepageBook[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
