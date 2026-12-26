import React, { useMemo, useState } from "react";
import { Play, Search as SearchIcon, X } from "lucide-react";
import { SURAHS } from "../data/surahs";
import { toTrackRef } from "../services/mp3quran";
import { Reciter, TrackRef } from "../types";

interface SearchViewProps {
  reciters: Reciter[];
  onOpenReciter: (reciterId: number) => void;
  onPlayTrack: (queue: TrackRef[], index: number) => void;
}

type SearchFilter = "all" | "full114" | "surahs";

export const SearchView: React.FC<SearchViewProps> = ({
  reciters,
  onOpenReciter,
  onPlayTrack,
}) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SearchFilter>("all");

  const defaultReciter = useMemo(
    () =>
      reciters.find((r) => r.name.toLowerCase().includes("mishary")) ??
      reciters.find((r) => r.maxSurahs === 114) ??
      reciters[0],
    [reciters]
  );

  const normalized = query.trim().toLowerCase();

  const matchingReciters = useMemo(() => {
    if (filter === "surahs") return [];
    let list = reciters;
    if (filter === "full114") {
      list = list.filter((r) => r.maxSurahs === 114);
    }
    if (!normalized) {
      return list.slice(0, 60);
    }
    return list
      .filter(
        (r) =>
          r.name.toLowerCase().includes(normalized) ||
          r.nameAr.includes(query.trim())
      )
      .slice(0, 80);
  }, [filter, normalized, query, reciters]);

  const matchingSurahs = useMemo(() => {
    if (filter === "full114") return [];
    if (!normalized) return filter === "surahs" ? SURAHS : SURAHS.slice(0, 12);
    return SURAHS.filter(
      (s) =>
        String(s.number) === normalized ||
        s.transliteration.toLowerCase().includes(normalized) ||
        s.nameEn.toLowerCase().includes(normalized) ||
        s.nameAr.includes(query.trim())
    );
  }, [filter, normalized, query]);

  return (
    <div className="p-6 md:p-8 space-y-6 pb-16">
      {/* Search Header */}
      <div className="space-y-4">
        <div className="relative max-w-xl">
          <SearchIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reciters (English or Arabic) or surahs (e.g. Al-Kahf, 18)..."
            className="w-full pl-11 pr-10 py-3 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-emerald)] outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: "all", label: `All (${reciters.length} Reciters)` },
              {
                id: "full114",
                label: `Full 114 Surahs (${reciters.filter((r) => r.maxSurahs === 114).length})`,
              },
              { id: "surahs", label: "All 114 Surahs" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-[var(--accent-emerald)] text-[#04110b]"
                  : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Matching Reciters */}
      {matchingReciters.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Reciters
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {matchingReciters.map((reciter) => (
              <button
                key={reciter.id}
                type="button"
                onClick={() => onOpenReciter(reciter.id)}
                className="p-4 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer space-y-2"
              >
                <div className="font-arabic text-lg text-[var(--accent-emerald)] truncate">
                  {reciter.nameAr}
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {reciter.name}
                </div>
                <div className="text-xs text-[var(--text-muted)] tabular-nums">
                  {reciter.maxSurahs} Surahs · {reciter.moshaf.length} Moshaf
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Matching Surahs */}
      {matchingSurahs.length > 0 && defaultReciter && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Surahs
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Quick play with {defaultReciter.name}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {matchingSurahs.map((surah) => {
              const moshaf =
                defaultReciter.moshaf.find((m) =>
                  m.surahList.includes(surah.number)
                ) ?? defaultReciter.moshaf[0];
              return (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => {
                    if (!moshaf) return;
                    const queue = moshaf.surahList.map((s) =>
                      toTrackRef(defaultReciter, moshaf, s)
                    );
                    const idx = moshaf.surahList.indexOf(surah.number);
                    onPlayTrack(queue, idx >= 0 ? idx : 0);
                  }}
                  className="group flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] text-xs font-semibold text-[var(--accent-emerald)] flex items-center justify-center tabular-nums shrink-0">
                    {surah.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {surah.transliteration}
                      </span>
                      <span className="font-arabic text-sm text-[var(--text-secondary)]">
                        {surah.nameAr}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate">
                      {surah.nameEn} · {surah.ayahCount} Ayahs
                    </div>
                  </div>
                  <Play className="w-4 h-4 text-[var(--accent-emerald)] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 fill-current" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {matchingReciters.length === 0 && matchingSurahs.length === 0 && (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          No reciters or surahs matched "{query}".
        </div>
      )}
    </div>
  );
};
