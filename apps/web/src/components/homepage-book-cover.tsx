import Image from "next/image";
import { BookOpen, Compass, Feather, Heart, Sparkles } from "lucide-react";
import type { HomepageBook } from "@bookrate/types";

const coverThemes = [
  {
    match: /fantasi/i,
    label: "Fantasi",
    palette: "from-indigo-950 via-violet-900 to-fuchsia-800",
    Icon: Sparkles,
  },
  {
    match: /romansa/i,
    label: "Romansa",
    palette: "from-rose-950 via-rose-800 to-orange-700",
    Icon: Heart,
  },
  {
    match: /historical/i,
    label: "Historical Fiction",
    palette: "from-amber-950 via-orange-900 to-red-800",
    Icon: Feather,
  },
  {
    match: /filsafat|nonfiksi/i,
    label: "Nonfiksi",
    palette: "from-teal-950 via-cyan-900 to-blue-800",
    Icon: Compass,
  },
  {
    match: /fiksi/i,
    label: "Fiksi",
    palette: "from-emerald-950 via-teal-900 to-lime-800",
    Icon: BookOpen,
  },
];

const defaultCoverTheme = {
  label: "Koleksi Buku",
  palette: "from-slate-950 via-blue-900 to-cyan-800",
  Icon: BookOpen,
};

function getCoverTheme(book: HomepageBook) {
  const taxonomy = [...book.genres, ...book.categories].join(" ");
  return (
    coverThemes.find((theme) => theme.match.test(taxonomy)) ?? defaultCoverTheme
  );
}

export function HomepageBookCover({
  book,
  large = false,
}: {
  book: HomepageBook;
  large?: boolean;
}) {
  if (book.coverImage) {
    return (
      <Image
        alt={`Sampul buku ${book.title}`}
        className={`aspect-[3/4] w-full rounded-xl object-cover shadow-lg ${large ? "max-w-[220px]" : ""}`}
        height={480}
        src={book.coverImage}
        unoptimized
        width={360}
      />
    );
  }

  const theme = getCoverTheme(book);
  const CoverIcon = theme.Icon;
  const category = book.genres[0] ?? book.categories[0] ?? theme.label;

  return (
    <div
      aria-label={`Sampul buku ${book.title}`}
      className={`relative isolate flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br ${theme.palette} p-4 text-white shadow-lg ${large ? "max-w-[220px] p-6 sm:max-w-[250px]" : ""}`}
      role="img"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <span className="absolute -right-8 -top-8 size-36 rounded-full border border-white/25" />
        <span className="absolute right-2 top-[24%] text-white/30">
          <CoverIcon className="size-20 stroke-[1.2]" />
        </span>
        <span className="absolute -bottom-10 -left-8 size-32 rounded-full border border-white/25" />
        <span className="absolute bottom-9 left-5 h-px w-20 rotate-[-18deg] bg-white/30" />
      </div>
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[9px] font-semibold tracking-[0.2em] text-white/85">
          BOOKRATE EDITION
        </span>
        <span className="max-w-[55%] truncate rounded-full bg-white/15 px-2 py-1 text-[8px] font-semibold uppercase tracking-wide text-white">
          {category}
        </span>
      </div>
      <span
        className={`relative z-10 break-words font-serif font-bold leading-[0.95] tracking-wide drop-shadow-sm ${large ? "text-3xl sm:text-4xl" : "text-lg"}`}
      >
        {book.title.toLocaleUpperCase("id")}
      </span>
      <span className="relative z-10 line-clamp-2 text-[9px] font-medium tracking-[0.14em] text-white/90">
        {book.authors.join(", ").toLocaleUpperCase("id") ||
          "PENULIS TIDAK DIKETAHUI"}
      </span>
    </div>
  );
}
