import React from "react";
import {
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { DownloadProgressEvent, TrackRef } from "../types";
import { ContextMenuTarget } from "./ContextMenu";
import { ReciterCover } from "./ReciterCover";

interface TrackRowProps {
  track: TrackRef;
  index?: number;
  subtitle?: string;
  showCover?: boolean;
  isCurrent: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  isDownloaded: boolean;
  downloadProgress?: DownloadProgressEvent;
  onPlay: () => void;
  onToggleLike: () => void;
  onDownload: () => void;
  onDeleteDownload?: () => void;
  onOpenContextMenu: (x: number, y: number, target: ContextMenuTarget) => void;
  onRemoveFromPlaylist?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  subtitle,
  showCover = false,
  isCurrent,
  isPlaying,
  isLiked,
  isDownloaded,
  downloadProgress,
  onPlay,
  onToggleLike,
  onDownload,
  onDeleteDownload,
  onOpenContextMenu,
  onRemoveFromPlaylist,
}) => {
  const surah = SURAH_BY_NUMBER.get(track.surahNumber);
  if (!surah) return null;

  const isDownloading =
    downloadProgress?.status === "queued" ||
    downloadProgress?.status === "downloading";

  const isError = downloadProgress?.status === "error";

  const pct =
    downloadProgress?.totalBytes && downloadProgress.totalBytes > 0
      ? Math.round(
          (downloadProgress.downloadedBytes / downloadProgress.totalBytes) * 100
        )
      : null;

  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenContextMenu(e.clientX, e.clientY, { kind: "track", track });
      }}
      className={`group flex items-center gap-3.5 px-3 py-2 rounded-xl transition-colors ${
        isCurrent
          ? "bg-[var(--accent-emerald-soft)]"
          : "hover:bg-white/[0.045]"
      }`}
    >
      {/* Index / Play button */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Play Surah ${surah.transliteration}`}
        className="w-7 h-7 flex items-center justify-center shrink-0 rounded-lg cursor-pointer"
      >
        <span
          className={`text-xs tabular-nums group-hover:hidden flex items-center justify-center ${
            isCurrent
              ? "text-[var(--accent-emerald)] font-bold"
              : "text-[var(--text-muted)]"
          }`}
        >
          {isCurrent && isPlaying ? (
            <span className="inline-flex items-end gap-[2px] h-3.5" aria-label="Playing">
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
              <span className="eq-bar w-[2.5px] h-full bg-[var(--accent-emerald)] rounded-full" />
            </span>
          ) : (
            index ?? surah.number
          )}
        </span>
        <span className="hidden group-hover:flex items-center justify-center text-[var(--text-primary)]">
          {isCurrent && isPlaying ? (
            <Pause className="w-4 h-4 fill-current text-[var(--accent-emerald)]" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </span>
      </button>

      {showCover && (
        <ReciterCover
          reciterId={track.reciterId}
          reciterName={track.reciterName}
          size="xs"
          rounded="lg"
        />
      )}

      <div className="min-w-0 flex-1 cursor-pointer" onClick={onPlay}>
        <div className="flex items-center gap-2.5">
          <span
            className={`text-sm font-semibold truncate ${
              isCurrent
                ? "text-[var(--accent-emerald)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            {surah.number}. {surah.transliteration}
          </span>
          <span className="hidden sm:inline font-arabic text-base text-[var(--text-secondary)] shrink-0">
            {surah.nameAr}
          </span>
        </div>
        <div className="text-xs text-[var(--text-muted)] truncate">
          {subtitle ??
            `${surah.nameEn} · ${surah.ayahCount} Ayahs · ${surah.revelationType}`}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isDownloaded ? (
          <button
            type="button"
            onClick={onDeleteDownload}
            title="Downloaded offline (click to remove)"
            aria-label="Downloaded offline"
            className="p-2 rounded-lg text-[var(--accent-emerald)] hover:bg-white/[0.06] cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
        ) : isDownloading ? (
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[var(--accent-emerald)] tabular-nums"
            title={
              downloadProgress?.status === "queued"
                ? "Queued for download"
                : "Downloading..."
            }
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {pct !== null ? `${pct}%` : ""}
          </span>
        ) : (
          <button
            type="button"
            onClick={onDownload}
            title={
              isError
                ? downloadProgress?.error || "Download failed — click to retry"
                : "Download surah for offline play"
            }
            aria-label={`Download ${surah.transliteration}`}
            className={`p-2 rounded-lg hover:bg-white/[0.06] transition-opacity cursor-pointer ${
              isError
                ? "text-rose-400 opacity-100"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-70 group-hover:opacity-100"
            }`}
          >
            <Download className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLike}
          aria-label={isLiked ? "Unlike surah" : "Like surah"}
          className={`p-2 rounded-lg hover:bg-white/[0.06] cursor-pointer ${
            isLiked
              ? "text-[var(--accent-emerald)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] opacity-70 group-hover:opacity-100"
          }`}
        >
          <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            onOpenContextMenu(rect.right - 220, rect.bottom + 6, {
              kind: "track",
              track,
            });
          }}
          title="More options & playlists"
          aria-label="More options and playlists"
          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] opacity-70 group-hover:opacity-100 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>

        {onRemoveFromPlaylist && (
          <button
            type="button"
            onClick={onRemoveFromPlaylist}
            title="Remove from playlist"
            aria-label="Remove from playlist"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-white/[0.06] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
