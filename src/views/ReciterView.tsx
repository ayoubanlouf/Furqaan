import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  Trash2,
} from "lucide-react";
import { SURAHS } from "../data/surahs";
import { arabicNormalize } from "../services/fuzzySearch";
import { makeTrackKey, toTrackRef } from "../services/mp3quran";
import {
  DownloadProgressEvent,
  HistoryItem,
  Reciter,
  TrackRef,
} from "../types";
import { ContextMenuTarget } from "../components/ContextMenu";
import { ReciterCover } from "../components/ReciterCover";
import { TrackRow } from "../components/TrackRow";
import { useI18n } from "../i18n";

interface ReciterViewProps {
  reciter: Reciter;
  initialMoshafId?: number;
  externalFilter?: string;
  isMobileSearchActive?: boolean;
  isFavoriteReciter: boolean;
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  history: HistoryItem[];
  currentTrackKey: string | null;
  isPlaying: boolean;
  onToggleFavoriteReciter: () => void;
  onPlayQueue: (queue: TrackRef[], startIndex: number, startAtSecs?: number) => void;
  onTogglePlayPause: () => void;
  onToggleFavoriteTrack: (track: TrackRef) => void;
  onDownloadTracks: (tracks: TrackRef[]) => void;
  onDeleteDownload: (trackKey: string) => void;
  onDeleteMoshafDownloads: (reciterId: number, moshafId: number) => void;
  onCancelDownloads: () => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
}

export const ReciterView: React.FC<ReciterViewProps> = ({
  reciter,
  initialMoshafId,
  externalFilter = "",
  isMobileSearchActive = false,
  isFavoriteReciter,
  favoriteTrackKeys,
  downloadedTrackKeys,
  downloadProgressMap,
  history,
  currentTrackKey,
  isPlaying,
  onToggleFavoriteReciter,
  onPlayQueue,
  onTogglePlayPause,
  onToggleFavoriteTrack,
  onDownloadTracks,
  onDeleteDownload,
  onDeleteMoshafDownloads,
  onCancelDownloads,
  onOpenContextMenu,
}) => {
  const [selectedMoshafId, setSelectedMoshafId] = useState<number>(
    initialMoshafId ?? reciter.moshaf[0]?.id ?? 0
  );
  const { t } = useI18n();
  const [surahFilter, setSurahFilter] = useState("");
  const [inlineSearchFocused, setInlineSearchFocused] = useState(false);

  useEffect(() => {
    setSelectedMoshafId(initialMoshafId ?? reciter.moshaf[0]?.id ?? 0);
    setSurahFilter("");
  }, [reciter.id, initialMoshafId, reciter.moshaf]);

  const activeMoshaf =
    reciter.moshaf.find((m) => m.id === selectedMoshafId) ?? reciter.moshaf[0];

  const tracks = useMemo(() => {
    if (!activeMoshaf) return [];
    return activeMoshaf.surahList.map((num) =>
      toTrackRef(reciter, activeMoshaf, num)
    );
  }, [activeMoshaf, reciter]);

  const filteredTracks = useMemo(() => {
    const rawFilter = externalFilter.trim() ? externalFilter : surahFilter;
    const q = rawFilter.trim().toLowerCase();
    if (!q) return tracks;
    const qAr = arabicNormalize(rawFilter);
    return tracks.filter((t) => {
      const s = SURAHS[t.surahNumber - 1];
      if (!s) return false;
      return (
        String(s.number) === q ||
        s.transliteration.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameAr.includes(rawFilter.trim()) ||
        (qAr.length > 0 && arabicNormalize(s.nameAr).includes(qAr))
      );
    });
  }, [externalFilter, surahFilter, tracks]);

  if (!activeMoshaf) return null;

  const downloadedCount = tracks.filter((t) =>
    downloadedTrackKeys.has(t.trackKey)
  ).length;
  const allDownloaded = tracks.length > 0 && downloadedCount === tracks.length;

  const activeBatchCount = tracks.filter((t) => {
    const p = downloadProgressMap.get(t.trackKey);
    return p && (p.status === "queued" || p.status === "downloading");
  }).length;

  const isThisMoshafActive = Boolean(
    currentTrackKey && tracks.some((t) => t.trackKey === currentTrackKey)
  );
  const lastHistoryItem = history.find(
    (h) => h.reciterId === reciter.id && h.moshafId === activeMoshaf.id
  );
  const handlePrimaryPlay = () => {
    if (isThisMoshafActive) {
      onTogglePlayPause();
      return;
    }
    if (lastHistoryItem) {
      const idx = tracks.findIndex((t) => t.trackKey === lastHistoryItem.trackKey);
      if (idx >= 0) {
        onPlayQueue(tracks, idx, lastHistoryItem.positionSecs);
        return;
      }
    }
    onPlayQueue(tracks, 0);
  };

  const collapseHeader = Boolean(
    isMobileSearchActive || inlineSearchFocused || surahFilter.trim().length > 0
  );

  return (
    <div className="pb-16">
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          collapseHeader
            ? "grid-rows-[0fr] opacity-0 md:grid-rows-[1fr] md:opacity-100"
            : "grid-rows-[1fr] opacity-100"
        }`}
      >
        <div className="overflow-hidden">
          {/* Artist / Reciter Hero with Ambient Color Bleed */}
          <header
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenContextMenu(e.clientX, e.clientY, {
                kind: "reciter",
                reciter,
              });
            }}
            className="relative px-6 pt-7 pb-6 space-y-5 overflow-hidden"
            style={{
              background:
                "radial-gradient(ellipse 80% 110% at 15% 0%, var(--accent-emerald-glow) 0%, transparent 72%)",
            }}
          >
        <div className="flex flex-col items-center text-center sm:flex-row sm:items-end sm:text-left gap-5">
          <ReciterCover
            reciterId={reciter.id}
            reciterName={reciter.name}
            reciterNameAr={reciter.nameAr}
            size="lg"
            rounded="2xl"
          />

          <div className="flex-1 min-w-0 space-y-2 w-full">
            <div className="font-arabic text-2xl text-[var(--accent-emerald)]">
              {reciter.nameAr}
            </div>
            <h1 className="text-2xl lg:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
              {reciter.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {activeMoshaf.surahList.length} {t("surahsAvailable")} ·{" "}
              {downloadedCount} {t("offlineCount")}
            </p>

            <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap pt-2">
              <button
                type="button"
                disabled={isThisMoshafActive && isPlaying}
                onClick={handlePrimaryPlay}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[var(--accent-contrast)] text-sm font-bold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-default"
              >
                {isThisMoshafActive && isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    {t("playing")}
                  </>
                ) : isThisMoshafActive || lastHistoryItem ? (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {t("resume")}
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {t("playAll")}
                  </>
                )}
              </button>

              {activeBatchCount > 0 ? (
                <button
                  type="button"
                  onClick={onCancelDownloads}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm font-semibold text-amber-400 cursor-pointer"
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("download")} ({activeBatchCount}) · {t("cancel")}
                </button>
              ) : allDownloaded ? (
                <button
                  type="button"
                  onClick={() =>
                    onDeleteMoshafDownloads(reciter.id, activeMoshaf.id)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/45 text-sm font-semibold text-[var(--accent-emerald)] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t("allOffline")} ({tracks.length})
                  <Trash2 className="w-3.5 h-3.5 ml-1 opacity-75" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onDownloadTracks(
                      tracks.filter((t) => !downloadedTrackKeys.has(t.trackKey))
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {t("downloadAll")} ({tracks.length - downloadedCount})
                </button>
              )}

              <button
                type="button"
                onClick={onToggleFavoriteReciter}
                aria-label={
                  isFavoriteReciter
                    ? "Remove reciter from favorites"
                    : "Follow reciter"
                }
                className={`p-2.5 rounded-full border transition-colors cursor-pointer ${
                  isFavoriteReciter
                    ? "bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/50 text-[var(--accent-emerald)]"
                    : "bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isFavoriteReciter ? "fill-current" : ""}`}
                />
              </button>

              <button
                type="button"
                aria-label="More reciter options"
                title="More options"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  onOpenContextMenu(rect.left, rect.bottom + 6, {
                    kind: "reciter",
                    reciter,
                  });
                }}
                className="p-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Moshaf / Recitation Selector */}
        {reciter.moshaf.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            {reciter.moshaf.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMoshafId(m.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  m.id === activeMoshaf.id
                    ? "bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                    : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]"
                }`}
              >
                {m.name} ({m.surahList.length})
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="mx-6 h-px bg-[var(--border-subtle)]" />
        </div>
      </div>

      {/* Surah Filter + List */}
      <div className="px-6 pt-3 md:pt-5 space-y-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={surahFilter}
            onFocus={() => setInlineSearchFocused(true)}
            onBlur={() => setInlineSearchFocused(false)}
            onChange={(e) => setSurahFilter(e.target.value)}
            placeholder="Filter surahs by name or number..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-emerald)] outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="space-y-0.5">
          {filteredTracks.map((track) => {
            const fullIdx = tracks.findIndex(
              (t) =>
                t.trackKey ===
                makeTrackKey(reciter.id, activeMoshaf.id, track.surahNumber)
            );
            return (
              <TrackRow
                key={track.trackKey}
                track={track}
                index={track.surahNumber}
                isCurrent={currentTrackKey === track.trackKey}
                isPlaying={isPlaying}
                isLiked={favoriteTrackKeys.has(track.trackKey)}
                isDownloaded={downloadedTrackKeys.has(track.trackKey)}
                downloadProgress={downloadProgressMap.get(track.trackKey)}
                onPlay={() => onPlayQueue(tracks, fullIdx >= 0 ? fullIdx : 0)}
                onToggleLike={() => onToggleFavoriteTrack(track)}
                onDownload={() => onDownloadTracks([track])}
                onDeleteDownload={() => onDeleteDownload(track.trackKey)}
                onOpenContextMenu={onOpenContextMenu}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
