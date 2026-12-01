import { Suspense } from "react";
import { Feedback, SiteFooter, SiteHeader } from "@bookrate/ui";
import PublicProfileClient from "./public-profile-client";

type SearchParams = Record<string, string | string[] | undefined>;

interface PublicProfilePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}

function PublicProfileLoading() {
  return (
    <div className="min-h-screen bg-page text-ink">
      <SiteHeader />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <Feedback status="loading" title="Memuat profil pembaca..." />
      </main>
      <SiteFooter />
    </div>
  );
}

async function PublicProfileResults({
  params,
  searchParams,
}: PublicProfilePageProps) {
  const [{ id }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const query = new URLSearchParams();
  for (const key of ["sort", "direction", "page", "pageSize"]) {
    const value = resolvedSearchParams[key];
    if (typeof value === "string") {
      query.set(key, value);
    } else if (Array.isArray(value)) {
      value.forEach((item) => query.append(key, item));
    }
  }

  const initialQuery = query.toString();
  return (
    <PublicProfileClient
      id={id}
      initialQuery={initialQuery}
      key={`${id}?${initialQuery}`}
    />
  );
}

export default function PublicProfilePage(props: PublicProfilePageProps) {
  return (
    <Suspense fallback={<PublicProfileLoading />}>
      <PublicProfileResults
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
