import React, { useState } from "react";
import { motion } from "motion/react";
import { Heart, Pause, Play, Sparkles } from "lucide-react";
import { SURAHS, SURAH_BY_NUMBER } from "../data/surahs";
import { isFeaturedReciter, toTrackRef } from "../services/mp3quran";
import { HistoryItem, Reciter, TrackRef } from "../types";
import { ReciterCover } from "../components/ReciterCover";
import { ContextMenuTarget } from "../components/ContextMenu";
import { useI18n } from "../i18n";

interface HomeViewProps {
  reciters: Reciter[];
  loading: boolean;
  error: string | null;
  history: HistoryItem[];
  favoriteReciterIds: number[];
  offlineMode: boolean;
  downloadedTrackKeys: Set<string>;
  currentTrackKey: string | null;
  isPlaying: boolean;
  onRetryLoad: () => void;
  onOpenReciter: (reciterId: number, moshafId?: number) => void;
  onToggleFavoriteReciter: (reciterId: number) => void;
  onPlayTrack: (queue: TrackRef[], index: number, startAtSecs?: number) => void;
  onTogglePlayPause: () => void;
  onGoSearch: () => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

const POPULAR_SURAH_NUMS = [1, 18, 36, 55, 67, 112];

export const HomeView: React.FC<HomeViewProps> = ({
  reciters,
  loading,
  error,
  history,
  favoriteReciterIds,
  offlineMode,
  downloadedTrackKeys,
  currentTrackKey,
  isPlaying,
  onRetryLoad,
  onOpenReciter,
  onToggleFavoriteReciter,
  onPlayTrack,
  onTogglePlayPause,
  onGoSearch,
  onOpenContextMenu,
}) => {
  const [homeChip, setHomeChip] = useState<"all" | "full114" | "surahs">("all");
  const { lang, t } = useI18n();

  const visibleReciters = offlineMode
    ? reciters.filter((r) =>
        r.moshaf.some((m) =>
          m.surahList.some((s) => downloadedTrackKeys.has(`${r.id}:${m.id}:${s}`))
        )
      )
    : reciters;

  const filteredByChip =
    homeChip === "full114"
      ? visibleReciters.filter((r) => r.maxSurahs === 114)
      : visibleReciters;

  const featured = filteredByChip
    .filter((r) => isFeaturedReciter(r) && r.maxSurahs >= 100)
    .slice(0, 12);

  const fallbackFeatured =
    featured.length > 0 ? featured : filteredByChip.slice(0, 12);

  const defaultReciter =
    reciters.find((r) => r.name.toLowerCase().includes("mishary")) ??
    reciters[0] ??
    null;

  if (loading && reciters.length === 0) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex gap-2">
          <div className="h-8 w-16 rounded-full bg-[var(--bg-elevated)] animate-pulse" />
          <div className="h-8 w-24 rounded-full bg-[var(--bg-elevated)] animate-pulse" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-xl bg-[var(--bg-elevated)] animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-[var(--bg-elevated)] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error && reciters.length === 0) {
    return (
      <div className="p-10 max-w-lg mx-auto text-center space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Could not load reciter catalog
        </h2>
        <p className="text-sm text-[var(--text-secondary)]">{error}</p>
        <button
          type="button"
          onClick={onRetryLoad}
          className="px-5 py-2.5 rounded-full bg-[var(--accent-emerald)] text-[#04110b] text-sm font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative p-6 space-y-8 pb-16">
      {/* Ambient Accent Aura at Top of Home */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-80 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 85% 100% at 22% 0%, var(--accent-emerald-glow) 0%, var(--accent-emerald-glow-soft) 45%, transparent 80%)",
        }}
      />

      {/* Top Filter Chips (Spotify-style) */}
      <div className="relative flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          {(
            [
              { id: "all", label: t("all") },
              { id: "full114", label: t("full114") },
              { id: "surahs", label: t("surahs") },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setHomeChip(chip.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                homeChip === chip.id
                  ? "bg-[var(--accent-emerald)] text-[var(--accent-contrast)]"
                  : "bg-white/[0.07] text-[var(--text-primary)] hover:bg-white/[0.12]"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          {reciters.length} {t("reciters")} · 114 {t("surahs")}
        </span>
      </div>

      {/* Spotify-style 2x3 Quick-Resume / Continue Listening Grid */}
      {history.length > 0 && homeChip !== "surahs" && (
        <section className="relative grid grid-cols-2 2xl:grid-cols-3 gap-2 sm:gap-2.5">
          {history.slice(0, 6).map((item) => {
            const surah = SURAH_BY_NUMBER.get(item.surahNumber);
            if (!surah) return null;
            const isActive = currentTrackKey === item.trackKey;
            return (
              <motion.div
                key={item.trackKey}
                whileHover={{ scale: 1.01 }}
                onClick={() => onOpenReciter(item.reciterId, item.moshafId)}
                className="group flex items-center gap-2.5 sm:gap-3 pr-2 sm:pr-3 rounded-xl bento-grid-card overflow-hidden text-left cursor-pointer"
              >
                <ReciterCover
                  reciterId={item.reciterId}
                  reciterName={item.reciterName}
                  size="sm"
                  rounded="lg"
                  className="rounded-none w-11 h-11 sm:w-14 sm:h-14"
                />
                <div className="min-w-0 flex-1 py-1.5">
                  <div
                    className={`text-xs sm:text-sm font-bold truncate ${
                      isActive ? "text-[var(--accent-emerald)]" : "text-[var(--text-primary)]"
                    }`}
                  >
                    {surah.number}. {lang === "ar" ? surah.nameAr : surah.transliteration}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[var(--text-secondary)] truncate">
                    {item.reciterName}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={isActive && isPlaying ? "Pause" : `Play ${surah.transliteration}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isActive) {
                      onTogglePlayPause();
                    } else {
                      onPlayTrack([item], 0, item.positionSecs);
                    }
                  }}
                  className={`hidden sm:flex w-9 h-9 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] items-center justify-center shadow-lg transition-opacity shrink-0 cursor-pointer ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {isActive && isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </motion.div>
            );
          })}
        </section>
      )}

      {/* Featured Reciters Shelf */}
      {homeChip !== "surahs" && (
        <section className="relative space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {offlineMode ? t("offlineLibrary") : t("featuredReciters")}
              </h2>
            </div>
            <button
              type="button"
              onClick={onGoSearch}
              className="text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {t("showAll")} ({filteredByChip.length})
            </button>
          </div>

          {fallbackFeatured.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-sm text-[var(--text-secondary)]">
              No downloaded reciters yet. Turn off Offline Mode or download a surah first.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3 sm:gap-3.5">
              {fallbackFeatured.map((reciter) => {
                const isFav = favoriteReciterIds.includes(reciter.id);
                const primaryMoshaf = reciter.moshaf[0];
                return (
                  <motion.div
                    key={reciter.id}
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => onOpenReciter(reciter.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onOpenContextMenu(e.clientX, e.clientY, {
                        kind: "reciter",
                        reciter,
                      });
                    }}
                    className="group p-3.5 rounded-2xl bento-grid-card cursor-pointer flex flex-col gap-3"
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
                        className={`hidden sm:flex w-8 h-8 rounded-full items-center justify-center backdrop-blur-md border transition-all absolute top-2 right-2 z-20 cursor-pointer opacity-0 group-hover:opacity-100 hover:scale-105 ${
                          isFav
                            ? "bg-black/65 border-[var(--accent-emerald)] text-[var(--accent-emerald)]"
                            : "bg-black/55 border-white/15 text-white"
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} />
                      </button>
                      {primaryMoshaf && (
                        <button
                          type="button"
                          aria-label={`Play ${reciter.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const queue = primaryMoshaf.surahList.map((s) =>
                              toTrackRef(reciter, primaryMoshaf, s)
                            );
                            onPlayTrack(queue, 0);
                          }}
                          className="hidden sm:flex w-10 h-10 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] items-center justify-center shadow-xl absolute bottom-2.5 right-2.5 z-20 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </button>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {reciter.name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums truncate">
                        {reciter.maxSurahs} Surahs · {reciter.moshaf.length}{" "}
                        {reciter.moshaf.length === 1 ? "Moshaf" : "Moshafs"}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Popular Surahs */}
      {defaultReciter && !offlineMode && (
        <section className="relative space-y-4">
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {t("popularSurahs")}
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
            {POPULAR_SURAH_NUMS.map((num) => {
              const surah = SURAHS[num - 1];
              const moshaf =
                defaultReciter.moshaf.find((m) => m.surahList.includes(num)) ??
                defaultReciter.moshaf[0];
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    if (!moshaf) return;
                    const queue = moshaf.surahList.map((s) =>
                      toTrackRef(defaultReciter, moshaf, s)
                    );
                    const idx = moshaf.surahList.indexOf(num);
                    onPlayTrack(queue, idx >= 0 ? idx : 0);
                  }}
                  className="group p-4 rounded-2xl bento-grid-card text-left cursor-pointer space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--accent-emerald)] tabular-nums">
                      {String(surah.number).padStart(3, "0")}
                    </span>
                    <span className="font-arabic text-base text-[var(--text-secondary)]">
                      {surah.nameAr}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {surah.transliteration}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {defaultReciter.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
