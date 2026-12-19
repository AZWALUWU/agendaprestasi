import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { useQuery } from "@tanstack/react-query";

import { useState, useEffect } from "react";

import { Search, Sparkles, X, ChevronLeft, ChevronRight } from "lucide-react";

import { Navbar } from "@frontend/components/Navbar";
import { PostCard } from "@frontend/components/PostCard";
import { PostCardSkeleton } from "@frontend/components/PostCardSkeleton";

import { useAuth } from "@frontend/hooks/use-auth";

import { posthog } from "@/lib/posthog/client";

import { track } from "@/lib/analytics/events";
import { EVENTS } from "@/lib/analytics/event-names";

type HomeSearch = {
  category?: string;
  page?: number;
};

export const Route = createFileRoute("/")({
  component: HomePage,

  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    category: typeof search.category === "string" ? search.category : undefined,

    page:
      typeof search.page === "number" ? search.page : Number(search.page) || 1,
  }),
});

function useDebounce(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(t);
  }, [value, delay]);

  return debounced;
}

function HomePage() {
  const { category, page = 1 } = Route.useSearch();

  const navigate = useNavigate();

  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 300);

  const { loading: authLoading } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["posts", category, debouncedSearch, page],

    queryFn: () =>
      fetch(
        `/api/posts?${new URLSearchParams({
          ...(category ? { category } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          page: String(page),
          limit: "12",
        })}`,
      ).then(async (response) => {
        if (!response.ok) throw new Error("Gagal memuat daftar post");
        return (await response.json()) as {
          posts: import("@backend/queries/posts").Post[];
          total: number;
          page: number;
          limit: number;
          totalPages: number;
        };
      }),

    enabled: !authLoading,

    staleTime: 3 * 60 * 1000,

    gcTime: 10 * 60 * 1000,
  });

  const posts = data?.posts ?? [];
  const totalPages = data?.totalPages ?? 1;

  const goToPage = (p: number) => {
    navigate({
      to: "/",
      search: (prev) => ({
        ...prev,
        page: p,
      }),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Reset pagination when search or category changes.

  useEffect(() => {
    navigate({
      to: "/",

      search: (prev) => ({
        ...prev,
        page: 1,
      }),

      replace: true,
    });
  }, [debouncedSearch, category, navigate]);

  // SEARCH TRACKING

  useEffect(() => {
    if (!debouncedSearch) return;
    track(EVENTS.SEARCH_USED, {
      query: debouncedSearch,
    });
    posthog.capture("search_performed", {
      query: debouncedSearch,
      category,
    });
  }, [debouncedSearch, category]);

  // PAGINATION TRACKING

  useEffect(() => {
    track("pagination_used", {
      page,
    });
  }, [page]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* HERO */}

      <section className="border-b bg-card px-4 py-12 text-center md:py-20">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Temukan <span className="text-primary">Beasiswa</span>,{" "}
            <span className="text-emerald">Lomba</span> &{" "}
            <span className="text-violet">Event</span> Terbaik
          </h1>
          <p className="mt-4 text-muted-foreground">
            Platform terlengkap untuk mencari beasiswa, kompetisi, dan event
            terbaru bagi pelajar dan mahasiswa Indonesia.
          </p>

          {/* SEARCH */}

          <div className="relative mx-auto mt-8 max-w-lg">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari beasiswa, lomba, atau event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari beasiswa, lomba, atau event"
              className="w-full rounded-full border bg-background py-3 pl-12 pr-10 text-sm shadow-sm outline-none ring-1 ring-transparent transition-all focus:ring-2 focus:ring-primary"
            />
            {search && (
              <button
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({
              length: 6,
            }).map((_, i) => (
              <PostCardSkeleton key={i} />
            ))}
          </div>
        ) : posts.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>

            {/* PAGINATION */}

            {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {/* PREV */}

                  <button
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  {/* PAGE NUMBERS */}

                  <div className="flex items-center gap-1">
                  {Array.from({
                    length: totalPages,
                  })
                    .slice(
                      Math.max(0, page - 3),
                      Math.min(totalPages, page + 2),
                    )
                    .map((_, i) => {
                      const pageNumber = Math.max(1, page - 2) + i;

                      return (
                        <button
                          key={pageNumber}
                          onClick={() => goToPage(pageNumber)}
                          className={`h-10 w-10 rounded-lg border text-sm font-medium transition-colors ${
                            pageNumber === page
                              ? "bg-primary text-primary-foreground"
                              : "hover:bg-secondary"
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    })}
                  </div>

                  {/* NEXT */}

                  <button
                    disabled={page >= totalPages}
                    onClick={() => goToPage(page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Sparkles className="mb-4 h-12 w-12 text-muted-foreground/40" />

            <h3 className="text-lg font-semibold text-muted-foreground">
              Belum ada postingan
            </h3>

            <p className="mt-1 text-sm text-muted-foreground/70">
              {search
                ? "Tidak ditemukan hasil untuk pencarian kamu."
                : "Nantikan beasiswa, lomba, dan event terbaru."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}