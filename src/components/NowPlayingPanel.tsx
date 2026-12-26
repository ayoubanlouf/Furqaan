import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  Heart,
  ListOrdered,
  Play,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { Reciter, TrackRef } from "../types";
import { getReciterPalette, ReciterCover } from "./ReciterCover";

interface NowPlayingPanelProps {
  open: boolean;
  width: number;
  currentTrack: TrackRef | null;
  reciter: Reciter | null;
  queue: TrackRef[];
  queueIndex: number;
  isLiked: boolean;
  isDownloaded: boolean;
  isFavoriteReciter: boolean;
  onClose: () => void;
  onToggleLike: (track: TrackRef) => void;
  onDownloadTrack: (track: TrackRef) => void;
  onToggleFavoriteReciter: (reciterId: number) => void;
  onOpenReciter: (reciterId: number, moshafId?: number) => void;
  onPlayAt: (index: number) => void;
}

export const NowPlayingPanel: React.FC<NowPlayingPanelProps> = ({
  open,
  width,
  currentTrack,
  reciter,
  queue,
  queueIndex,
  isLiked,
  isDownloaded,
  isFavoriteReciter,
  onClose,
  onToggleLike,
  onDownloadTrack,
  onToggleFavoriteReciter,
  onOpenReciter,
  onPlayAt,
}) => {
  const [tab, setTab] = useState<"now" | "queue">("now");

  if (!open) return null;

  const surah = currentTrack
    ? SURAH_BY_NUMBER.get(currentTrack.surahNumber)
    : null;
  const palette = currentTrack
    ? getReciterPalette(currentTrack.reciterId)
    : null;

  const upcoming = queue
    .map((track, idx) => ({ track, idx }))
    .slice(Math.max(0, queueIndex + 1), Math.max(0, queueIndex + 8));

  return (
    <aside
      className="shrink-0 h-full bento-panel flex flex-col overflow-hidden"
      style={{
        width: `${width}px`,
        backgroundImage:
          "radial-gradient(ellipse 120% 45% at 50% 0%, var(--accent-emerald-glow-soft) 0%, transparent 72%)",
      }}
    >
      {/* Panel Header */}
      <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[var(--bg-elevated)] p-0.5 rounded-full border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTab("now")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              tab === "now"
                ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            Now Playing
          </button>
          <button
            type="button"
            onClick={() => setTab("queue")}
            className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === "queue"
                ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <ListOrdered className="w-3 h-3" />
            Queue ({queue.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === "now" ? (
          currentTrack && surah ? (
            <>
              {/* Big Album/Reciter Artwork with Ambient Glow */}
              <div className="relative">
                {palette && (
                  <div
                    aria-hidden="true"
                    className="absolute -inset-3 rounded-3xl blur-2xl opacity-35 pointer-events-none"
                    style={{ background: palette.glow }}
                  />
                )}
                <ReciterCover
                  reciterId={currentTrack.reciterId}
                  reciterName={currentTrack.reciterName}
                  reciterNameAr={reciter?.nameAr}
                  surahNumber={currentTrack.surahNumber}
                  size="xl"
                  rounded="2xl"
                />
              </div>

              {/* Track Title & Quick Actions */}
              <div className="flex items-start justify-between gap-2 pt-1">
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)] truncate">
                    {surah.number}. {surah.transliteration}
                  </h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-arabic text-base text-[var(--accent-emerald)]">
                      {surah.nameAr}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      · {surah.nameEn}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReciter(currentTrack.reciterId, currentTrack.moshafId)
                    }
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline mt-1 block truncate cursor-pointer"
                  >
                    {currentTrack.reciterName}
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleLike(currentTrack)}
                    aria-label="Like surah"
                    className={`p-2 rounded-full hover:bg-[var(--bg-hover)] cursor-pointer ${
                      isLiked
                        ? "text-[var(--accent-emerald)]"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`}
                    />
                  </button>
                  {isDownloaded ? (
                    <span
                      title="Available offline"
                      className="p-2 text-[var(--accent-emerald)]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDownloadTrack(currentTrack)}
                      title="Download surah"
                      aria-label="Download surah"
                      className="p-2 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* About the Reciter Card */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    About the Reciter
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteReciter(currentTrack.reciterId)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isFavoriteReciter
                        ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/50 text-[var(--accent-emerald)]"
                        : "border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <UserPlus className="w-3 h-3" />
                    {isFavoriteReciter ? "Following" : "Follow"}
                  </button>
                </div>
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {currentTrack.reciterName}
                  </div>
                  {reciter?.nameAr && (
                    <div className="font-arabic text-base text-[var(--text-secondary)]">
                      {reciter.nameAr}
                    </div>
                  )}
                  <div className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                    {currentTrack.moshafName}
                    {reciter ? ` · ${reciter.maxSurahs} Surahs` : ""}
                  </div>
                </div>
              </div>

              {/* Next in Queue Preview */}
              {upcoming.length > 0 && (
                <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Next in Queue
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab("queue")}
                      className="text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Open queue
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {upcoming.slice(0, 3).map(({ track, idx }) => {
                      const s = SURAH_BY_NUMBER.get(track.surahNumber);
                      return (
                        <button
                          key={`${track.trackKey}-${idx}`}
                          type="button"
                          onClick={() => onPlayAt(idx)}
                          className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-[var(--bg-hover)] text-left cursor-pointer group"
                        >
                          <ReciterCover
                            reciterId={track.reciterId}
                            reciterName={track.reciterName}
                            size="xs"
                            rounded="lg"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {s?.number}. {s?.transliteration}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate">
                              {track.reciterName}
                            </div>
                          </div>
                          <Play className="w-3.5 h-3.5 text-[var(--accent-emerald)] opacity-0 group-hover:opacity-100 fill-current" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* V2 Synced Ayahs Teaser Card */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Synced Ayahs & Translation
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Verse-by-verse Arabic text, translations, and word sync are planned for V2.
                </p>
              </div>
            </>
          ) : (
            <div className="py-16 text-center space-y-2">
              <div className="text-sm font-semibold text-[var(--text-secondary)]">
                Nothing playing yet
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Pick any reciter or surah to see cover art, recitation details, and queue.
              </p>
            </div>
          )
        ) : queue.length === 0 ? (
          <div className="py-16 text-center text-xs text-[var(--text-muted)]">
            Queue is empty.
          </div>
        ) : (
          <div className="space-y-1">
            {queue.map((t, idx) => {
              const s = SURAH_BY_NUMBER.get(t.surahNumber);
              const active = idx === queueIndex;
              return (
                <button
                  key={`${t.trackKey}-${idx}`}
                  type="button"
                  onClick={() => onPlayAt(idx)}
                  className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]"
                      : "hover:bg-[var(--bg-hover)] text-[var(--text-primary)]"
                  }`}
                >
                  <ReciterCover
                    reciterId={t.reciterId}
                    reciterName={t.reciterName}
                    size="xs"
                    rounded="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">
                      {s?.number}. {s?.transliteration ?? `Surah ${t.surahNumber}`}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {t.reciterName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
