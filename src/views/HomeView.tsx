import React from "react";
import { ArrowRight, Clock, Play, Sparkles, UserCheck } from "lucide-react";
import { SURAHS, SURAH_BY_NUMBER } from "../data/surahs";
import { isFeaturedReciter, toTrackRef } from "../services/mp3quran";
import { HistoryItem, Reciter, TrackRef } from "../types";

interface HomeViewProps {
  reciters: Reciter[];
  loading: boolean;
  error: string | null;
  history: HistoryItem[];
  favoriteReciterIds: number[];
  offlineMode: boolean;
  downloadedTrackKeys: Set<string>;
  onRetryLoad: () => void;
  onOpenReciter: (reciterId: number, moshafId?: number) => void;
  onPlayTrack: (queue: TrackRef[], index: number, startAtSecs?: number) => void;
  onGoSearch: () => void;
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
  onRetryLoad,
  onOpenReciter,
  onPlayTrack,
  onGoSearch,
}) => {
  const visibleReciters = offlineMode
    ? reciters.filter((r) =>
        r.moshaf.some((m) =>
          m.surahList.some((s) => downloadedTrackKeys.has(`${r.id}:${m.id}:${s}`))
        )
      )
    : reciters;

  const featured = visibleReciters
    .filter((r) => isFeaturedReciter(r) && r.maxSurahs >= 100)
    .slice(0, 12);

  const fallbackFeatured =
    featured.length > 0 ? featured : visibleReciters.slice(0, 12);

  const defaultReciter =
    reciters.find((r) => r.name.toLowerCase().includes("mishary")) ??
    reciters[0] ??
    null;

  if (loading && reciters.length === 0) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-8 w-56 rounded-lg bg-[var(--bg-elevated)] animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-[var(--bg-elevated)] animate-pulse"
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
    <div className="p-6 md:p-8 space-y-10 pb-16">
      {/* Greeting Banner */}
      <section className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Assalamu Alaikum
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-xl">
            {reciters.length > 0
              ? `${reciters.length} reciters ready to stream or download for offline listening.`
              : "Browse reciters and surahs."}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoSearch}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[#04110b] text-sm font-semibold shrink-0 cursor-pointer transition-colors"
        >
          <span>Explore All Reciters</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Continue Listening */}
      {history.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--accent-emerald)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Continue Listening
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => {
              const surah = SURAH_BY_NUMBER.get(item.surahNumber);
              if (!surah) return null;
              return (
                <button
                  key={item.trackKey}
                  type="button"
                  onClick={() => onPlayTrack([item], 0, item.positionSecs)}
                  className="group flex items-center gap-3.5 p-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-[var(--bg-surface)] flex flex-col items-center justify-center shrink-0">
                    <span className="font-arabic text-base text-[var(--accent-emerald)]">
                      {surah.nameAr}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {surah.number}. {surah.transliteration}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {item.reciterName}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[var(--accent-emerald)] text-[#04110b] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Reciters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {offlineMode ? "Downloaded Reciters" : "Featured Reciters"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoSearch}
            className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            See all ({visibleReciters.length})
          </button>
        </div>

        {fallbackFeatured.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center text-sm text-[var(--text-secondary)]">
            No downloaded reciters yet. Turn off Offline Mode or download a surah first.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {fallbackFeatured.map((reciter) => {
              const isFav = favoriteReciterIds.includes(reciter.id);
              const primaryMoshaf = reciter.moshaf[0];
              return (
                <div
                  key={reciter.id}
                  onClick={() => onOpenReciter(reciter.id)}
                  className="group p-4 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] transition-colors cursor-pointer flex flex-col gap-3"
                >
                  <div className="relative aspect-square rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col items-center justify-center p-3 text-center">
                    <span className="font-arabic text-xl text-[var(--text-primary)] leading-snug line-clamp-2">
                      {reciter.nameAr}
                    </span>
                    {isFav && (
                      <UserCheck className="w-3.5 h-3.5 text-[var(--accent-emerald)] absolute top-2.5 right-2.5" />
                    )}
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
                        className="w-10 h-10 rounded-full bg-[var(--accent-emerald)] text-[#04110b] flex items-center justify-center shadow-lg absolute bottom-2.5 right-2.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </button>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {reciter.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                      {reciter.maxSurahs} Surahs · {reciter.moshaf.length}{" "}
                      {reciter.moshaf.length === 1 ? "recitation" : "recitations"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Surah Picks */}
      {defaultReciter && !offlineMode && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Popular Surahs
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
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
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--accent-emerald)] tabular-nums">
                      {String(surah.number).padStart(3, "0")}
                    </span>
                    <span className="font-arabic text-base text-[var(--text-secondary)]">
                      {surah.nameAr}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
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
