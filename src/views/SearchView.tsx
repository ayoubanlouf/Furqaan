import React, { useMemo, useState } from "react";
import { Heart, Play, Sparkles } from "lucide-react";
import { SURAHS } from "../data/surahs";
import {
  arabicNormalize,
  findClosestReciters,
  findClosestSurahs,
} from "../services/fuzzySearch";
import { toTrackRef } from "../services/mp3quran";
import { Reciter, TrackRef } from "../types";
import { ReciterCover } from "../components/ReciterCover";
import { ContextMenuTarget } from "../components/ContextMenu";
import { useI18n } from "../i18n";

interface SearchViewProps {
  reciters: Reciter[];
  query: string;
  favoriteReciterIds: number[];
  onOpenReciter: (reciterId: number, moshafId?: number) => void;
  onToggleFavoriteReciter: (reciterId: number) => void;
  onPlayTrack: (queue: TrackRef[], index: number) => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

type SearchFilter =
  | "all"
  | "hafs"
  | "mujawwad"
  | "warsh"
  | "qalon"
  | "shubah"
  | "other"
  | "surahs";

function matchesRiwayah(moshafName: string, filter: SearchFilter): boolean {
  const n = moshafName.toLowerCase();
  if (filter === "mujawwad") return /mojawwad|mujawwad/.test(n);
  if (filter === "hafs") return /hafs/.test(n) && !/mojawwad|mujawwad/.test(n);
  if (filter === "warsh") return /warsh/.test(n);
  if (filter === "qalon") return /qalon|qalun/.test(n);
  if (filter === "shubah") return /shu'?bah|shuba/.test(n);
  if (filter === "other") {
    return !/hafs|warsh|qalon|qalun|shu'?bah|shuba|quranicaudio/.test(n);
  }
  return true;
}

export const SearchView: React.FC<SearchViewProps> = ({
  reciters,
  query,
  favoriteReciterIds,
  onOpenReciter,
  onToggleFavoriteReciter,
  onPlayTrack,
  onOpenContextMenu,
}) => {
  const [filter, setFilter] = useState<SearchFilter>("all");
  const [visibleCount, setVisibleCount] = useState(60);
  const { t } = useI18n();

  const defaultReciter = useMemo(
    () =>
      reciters.find((r) => r.name.toLowerCase().includes("mishary")) ??
      reciters.find((r) => r.maxSurahs === 114) ??
      reciters[0],
    [reciters]
  );

  const normalized = query.trim().toLowerCase();
  const normalizedAr = arabicNormalize(query);

  const matchingReciters = useMemo(() => {
    if (filter === "surahs") return [];
    let list = reciters;
    if (filter !== "all") {
      list = list.filter((r) =>
        r.moshaf.some((m) => matchesRiwayah(m.name, filter))
      );
    }
    if (!normalized) {
      return list;
    }
    return list
      .filter(
        (r) =>
          r.name.toLowerCase().includes(normalized) ||
          r.nameAr.includes(query.trim()) ||
          (normalizedAr.length > 0 && arabicNormalize(r.nameAr).includes(normalizedAr))
      );
  }, [filter, normalized, normalizedAr, query, reciters]);

  const matchingSurahs = useMemo(() => {
    if (filter !== "all" && filter !== "surahs") return [];
    if (!normalized) return filter === "surahs" ? SURAHS : SURAHS.slice(0, 12);
    return SURAHS.filter(
      (s) =>
        String(s.number) === normalized ||
        s.transliteration.toLowerCase().includes(normalized) ||
        s.nameEn.toLowerCase().includes(normalized) ||
        s.nameAr.includes(query.trim()) ||
        (normalizedAr.length > 0 && arabicNormalize(s.nameAr).includes(normalizedAr))
    );
  }, [filter, normalized, normalizedAr, query]);

  const suggestedReciters = useMemo(() => {
    if (!normalized || matchingReciters.length >= 6 || filter === "surahs") {
      return [];
    }
    const pool =
      filter !== "all"
        ? reciters.filter((r) => r.moshaf.some((m) => matchesRiwayah(m.name, filter)))
        : reciters;
    const seenIds = new Set(matchingReciters.map((r) => r.id));
    return findClosestReciters(pool, query).filter((r) => !seenIds.has(r.id));
  }, [filter, matchingReciters, normalized, query, reciters]);

  const suggestedSurahs = useMemo(() => {
    if (!normalized || matchingSurahs.length > 0 || (filter !== "all" && filter !== "surahs")) {
      return [];
    }
    return findClosestSurahs(SURAHS, query);
  }, [filter, matchingSurahs.length, normalized, query]);

  const filterTabs = useMemo(() => {
    const candidates: { id: SearchFilter; label: string }[] = [
      { id: "all", label: t("all") },
      { id: "hafs", label: "Hafs" },
      { id: "mujawwad", label: "Mujawwad" },
      { id: "warsh", label: "Warsh" },
      { id: "qalon", label: "Qalon" },
      { id: "shubah", label: "Shu'bah" },
      { id: "other", label: "Other Riwayat" },
      { id: "surahs", label: t("surahs") },
    ];
    return candidates.filter((c) => {
      if (c.id === "all" || c.id === "surahs") return true;
      return reciters.some((r) => r.moshaf.some((m) => matchesRiwayah(m.name, c.id)));
    });
  }, [reciters, t]);

  const displayReciters =
    matchingReciters.length > 0
      ? [...matchingReciters, ...suggestedReciters]
      : suggestedReciters;
  const displaySurahs =
    matchingSurahs.length > 0 ? matchingSurahs : suggestedSurahs;
  const isFuzzyReciters =
    matchingReciters.length === 0 && suggestedReciters.length > 0;
  const isFuzzySurahs =
    matchingSurahs.length === 0 && suggestedSurahs.length > 0;

  return (
    <div className="p-6 space-y-6 pb-16">
      {/* Filter Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFilter(tab.id);
              setVisibleCount(60);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab.id
                ? "bg-[var(--accent-emerald)] text-[var(--accent-contrast)]"
                : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Matching or Closest-Match Reciters */}
      {displayReciters.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            {isFuzzyReciters && (
              <Sparkles className="w-4 h-4 text-[var(--accent-emerald)]" />
            )}
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {isFuzzyReciters
                ? `${t("closestReciters")} ("${query}")`
                : t("reciters")}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-3 sm:gap-3.5">
            {displayReciters.slice(0, visibleCount).map((reciter) => {
              const isFav = favoriteReciterIds.includes(reciter.id);
              return (
                <div
                  key={reciter.id}
                  onClick={() => {
                    const matchedMoshaf =
                      filter !== "all" && filter !== "surahs"
                        ? reciter.moshaf.find((m) => matchesRiwayah(m.name, filter))
                        : undefined;
                    onOpenReciter(reciter.id, matchedMoshaf?.id);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenContextMenu(e.clientX, e.clientY, {
                      kind: "reciter",
                      reciter,
                    });
                  }}
                  className="group p-3.5 rounded-2xl bento-grid-card text-left cursor-pointer space-y-2.5 relative"
                >
                  <div className="relative">
                    <ReciterCover
                      reciterId={reciter.id}
                      reciterName={reciter.name}
                      reciterNameAr={reciter.nameAr}
                      size="md"
                      rounded="xl"
                    />
                    <button
                      type="button"
                      aria-label={isFav ? `Unfollow ${reciter.name}` : `Follow ${reciter.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavoriteReciter(reciter.id);
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-all absolute top-2 right-2 z-20 cursor-pointer opacity-0 group-hover:opacity-100 hover:scale-105 ${
                        isFav
                          ? "bg-black/65 border-[var(--accent-emerald)] text-[var(--accent-emerald)]"
                          : "bg-black/55 border-white/15 text-white"
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                    </button>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {reciter.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] tabular-nums truncate">
                      {reciter.maxSurahs}{" "}
                      {reciter.maxSurahs === 1 ? "Surah" : "Surahs"} ·{" "}
                      {reciter.moshaf.length}{" "}
                      {reciter.moshaf.length === 1 ? "Moshaf" : "Moshafs"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {displayReciters.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 60)}
                className="px-5 py-2 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                Show more ({displayReciters.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </section>
      )}

      {/* Matching or Closest-Match Surahs */}
      {displaySurahs.length > 0 && defaultReciter && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {isFuzzySurahs
                ? `${t("closestSurahs")} ("${query}")`
                : t("surahs")}
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Quick play with {defaultReciter.name}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-2.5">
            {displaySurahs.map((surah) => {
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
                  className="group flex items-center gap-3 p-3 rounded-xl bento-grid-card text-left cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] text-xs font-bold text-[var(--accent-emerald)] flex items-center justify-center tabular-nums shrink-0">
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

      {displayReciters.length === 0 && displaySurahs.length === 0 && (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          No reciters or surahs matched "{query}".
        </div>
      )}
    </div>
  );
};
