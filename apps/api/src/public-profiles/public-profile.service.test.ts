import { describe, expect, test } from "bun:test";
import { PublicProfileService } from "./public-profile.service";

const profile = {
  profile: {
    id: "reader-1",
    name: "Ayu Pembaca",
    image: null,
    bio: "Menikmati cerita.",
    joinedAt: "2026-01-01T00:00:00.000Z",
    reviewCount: 1,
  },
  reviews: [
    {
      id: "review-1",
      rating: 5,
      content: "Kisah yang berkesan.",
      createdAt: "2026-01-02T00:00:00.000Z",
      book: { title: "Laut Bercerita", slug: "laut-bercerita" },
    },
  ],
  pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
};

describe("PublicProfileService", () => {
  test("returns public profile data from its repository", async () => {
    const service = new PublicProfileService({
      getPublicProfile: async () => profile,
    });

    await expect(
      service.getPublicProfile("reader-1", {
        sort: "newest",
        direction: "desc",
        page: 1,
        pageSize: 20,
      }),
    ).resolves.toEqual(profile);
  });

  test("raises a not-found response for an unknown profile", async () => {
    const service = new PublicProfileService({
      getPublicProfile: async () => null,
    });

    await expect(
      service.getPublicProfile("missing-reader", {
        sort: "newest",
        direction: "desc",
        page: 1,
        pageSize: 20,
      }),
    ).rejects.toMatchObject({
      status: 404,
      response: { code: "PROFILE_NOT_FOUND" },
    });
  });
});
