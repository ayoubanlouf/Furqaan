import React, { useMemo, useState } from "react";
import { CheckCircle2, Download, Loader2, MoreHorizontal, Pause, Play, Trash2 } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { arabicNormalize } from "../services/fuzzySearch";
import { DownloadProgressEvent, HistoryItem, Playlist, TrackRef } from "../types";
import { ContextMenuTarget } from "../components/ContextMenu";
import { PlaylistMosaicCover } from "../components/ReciterCover";
import { TrackRow } from "../components/TrackRow";
import { useI18n } from "../i18n";

interface PlaylistViewProps {
  playlist: Playlist;
  searchQuery?: string;
  isMobileSearchActive?: boolean;
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  history: HistoryItem[];
  currentTrackKey: string | null;
  isPlaying: boolean;
  onPlayQueue: (queue: TrackRef[], startIndex: number, startAtSecs?: number) => void;
  onTogglePlayPause: () => void;
  onDownloadTracks: (tracks: TrackRef[]) => void;
  onDeleteDownload: (trackKey: string) => void;
  onToggleFavoriteTrack: (track: TrackRef) => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
  onRemoveFromPlaylist: (playlistId: string, trackKey: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onCancelDownloads?: () => void;
}

export const PlaylistView: React.FC<PlaylistViewProps> = ({
  playlist,
  searchQuery = "",
  isMobileSearchActive = false,
  favoriteTrackKeys,
  downloadedTrackKeys,
  downloadProgressMap,
  history,
  currentTrackKey,
  isPlaying,
  onPlayQueue,
  onTogglePlayPause,
  onDownloadTracks,
  onDeleteDownload,
  onToggleFavoriteTrack,
  onOpenContextMenu,
  onRemoveFromPlaylist,
  onDeletePlaylist,
  onCancelDownloads,
}) => {
  const { t } = useI18n();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const activeBatchCount = useMemo(() => {
    let n = 0;
    for (const t of playlist.tracks) {
      const p = downloadProgressMap.get(t.trackKey);
      if (p && (p.status === "queued" || p.status === "downloading")) n++;
    }
    return n;
  }, [downloadProgressMap, playlist.tracks]);
  const missingDownloads = playlist.tracks.filter(
    (t) => !downloadedTrackKeys.has(t.trackKey)
  );
  const allDownloaded =
    playlist.tracks.length > 0 && missingDownloads.length === 0;

  const playlistKeySet = new Set(playlist.tracks.map((t) => t.trackKey));
  const isThisPlaylistActive = Boolean(
    currentTrackKey && playlistKeySet.has(currentTrackKey)
  );
  const lastHistoryItem = history.find((h) => playlistKeySet.has(h.trackKey));

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qAr = arabicNormalize(searchQuery);
    const entries = playlist.tracks.map((track, idx) => ({ track, idx }));
    if (!q) return entries;
    return entries.filter(({ track }) => {
      const s = SURAH_BY_NUMBER.get(track.surahNumber);
      return (
        String(track.surahNumber) === q ||
        track.reciterName.toLowerCase().includes(q) ||
        track.moshafName.toLowerCase().includes(q) ||
        (s &&
          (s.transliteration.toLowerCase().includes(q) ||
            s.nameEn.toLowerCase().includes(q) ||
            s.nameAr.includes(searchQuery.trim()) ||
            (qAr.length > 0 && arabicNormalize(s.nameAr).includes(qAr))))
      );
    });
  }, [playlist.tracks, searchQuery]);

  const handlePrimaryPlay = () => {
    if (playlist.tracks.length === 0) return;
    if (isThisPlaylistActive) {
      onTogglePlayPause();
      return;
    }
    if (lastHistoryItem) {
      const idx = playlist.tracks.findIndex(
        (t) => t.trackKey === lastHistoryItem.trackKey
      );
      if (idx >= 0) {
        onPlayQueue(playlist.tracks, idx, lastHistoryItem.positionSecs);
        return;
      }
    }
    onPlayQueue(playlist.tracks, 0);
  };

  return (
    <div className="pb-16">
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          isMobileSearchActive
            ? "grid-rows-[0fr] opacity-0 md:grid-rows-[1fr] md:opacity-100"
            : "grid-rows-[1fr] opacity-100"
        }`}
      >
        <div className="overflow-hidden">
          <header
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenContextMenu(e.clientX, e.clientY, {
                kind: "playlist",
                playlist,
              });
            }}
            className="px-6 md:px-8 pt-8 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 80% 110% at 15% 0%, var(--accent-emerald-glow) 0%, transparent 72%)",
            }}
          >
        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left min-w-0">
          <PlaylistMosaicCover
            tracks={playlist.tracks}
            sizeClass="w-24 h-24 rounded-2xl shrink-0"
          />
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl xl:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] truncate">
              {playlist.name}
            </h1>
            {playlist.description && (
              <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                {playlist.description}
              </p>
            )}
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              {playlist.tracks.length}{" "}
              {playlist.tracks.length === 1 ? "Surah" : t("surahs")}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            disabled={playlist.tracks.length === 0 || (isThisPlaylistActive && isPlaying)}
            onClick={handlePrimaryPlay}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-50 disabled:cursor-default cursor-pointer"
          >
            {isThisPlaylistActive && isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                {t("playing")}
              </>
            ) : isThisPlaylistActive || lastHistoryItem ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                {t("resume")}
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                {t("play")}
              </>
            )}
          </button>

          {playlist.tracks.length > 0 &&
            (activeBatchCount > 0 ? (
              <button
                type="button"
                onClick={onCancelDownloads}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-sm font-semibold text-amber-400 cursor-pointer"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("download")} ({activeBatchCount}) · {t("cancel")}
              </button>
            ) : allDownloaded ? (
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                {t("playlistOffline")}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onDownloadTracks(missingDownloads)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {t("downloadPlaylist")} ({missingDownloads.length})
              </button>
            ))}

          <button
            type="button"
            aria-label="More playlist options"
            title="More options"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              onOpenContextMenu(rect.left, rect.bottom + 6, {
                kind: "playlist",
                playlist,
              });
            }}
            className="p-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={t("deletePlaylist")}
            className="p-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-rose-950/60 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="mx-6 md:mx-8 h-px bg-[var(--border-subtle)]" />
        </div>
      </div>

      {isMobileSearchActive && (
        <div className="md:hidden px-6 pt-3 pb-1 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span className="font-bold text-[var(--text-primary)] truncate">
            {playlist.name}
          </span>
          <span className="tabular-nums shrink-0">
            {filteredEntries.length} / {playlist.tracks.length}
          </span>
        </div>
      )}

      <div className="px-6 md:px-8 pt-3 md:pt-5">
        {playlist.tracks.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              {t("playlistEmpty")}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {t("playlistEmptyHint")}
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">
            {t("noMatchesFor")} "{searchQuery.trim()}"
          </div>
        ) : (
          <div className="space-y-0.5">
            {filteredEntries.map(({ track, idx }) => {
              const surah = SURAH_BY_NUMBER.get(track.surahNumber);
              return (
                <TrackRow
                  key={track.trackKey}
                  track={track}
                  index={idx + 1}
                  showCover
                  subtitle={`${track.reciterName} · ${track.moshafName}${
                    surah ? ` · ${surah.nameEn}` : ""
                  }`}
                  isCurrent={currentTrackKey === track.trackKey}
                  isPlaying={isPlaying}
                  isLiked={favoriteTrackKeys.has(track.trackKey)}
                  isDownloaded={downloadedTrackKeys.has(track.trackKey)}
                  downloadProgress={downloadProgressMap.get(track.trackKey)}
                  onPlay={() => onPlayQueue(playlist.tracks, idx)}
                  onToggleLike={() => onToggleFavoriteTrack(track)}
                  onDownload={() => onDownloadTracks([track])}
                  onDeleteDownload={() => onDeleteDownload(track.trackKey)}
                  onOpenContextMenu={onOpenContextMenu}
                  onRemoveFromPlaylist={() =>
                    onRemoveFromPlaylist(playlist.id, track.trackKey)
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setConfirmDelete(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("deletePlaylist")}
            className="w-full max-w-sm rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {t("deletePlaylist")}?
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Delete <span className="font-semibold text-[var(--text-primary)]">{playlist.name}</span>? This cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-full bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDeletePlaylist(playlist.id);
                }}
                className="px-4 py-2 rounded-full bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
