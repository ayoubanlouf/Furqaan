import React from "react";
import { CheckCircle2, Download, Play, Trash2 } from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { DownloadProgressEvent, Playlist, TrackRef } from "../types";
import { PlaylistMosaicCover } from "../components/ReciterCover";
import { TrackRow } from "../components/TrackRow";

interface PlaylistViewProps {
  playlist: Playlist;
  playlists: Playlist[];
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  downloadProgressMap: Map<string, DownloadProgressEvent>;
  currentTrackKey: string | null;
  isPlaying: boolean;
  onPlayQueue: (queue: TrackRef[], startIndex: number) => void;
  onDownloadTracks: (tracks: TrackRef[]) => void;
  onDeleteDownload: (trackKey: string) => void;
  onToggleFavoriteTrack: (track: TrackRef) => void;
  onAddToPlaylist: (playlistId: string, track: TrackRef) => void;
  onRemoveFromPlaylist: (playlistId: string, trackKey: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
}

export const PlaylistView: React.FC<PlaylistViewProps> = ({
  playlist,
  playlists,
  favoriteTrackKeys,
  downloadedTrackKeys,
  downloadProgressMap,
  currentTrackKey,
  isPlaying,
  onPlayQueue,
  onDownloadTracks,
  onDeleteDownload,
  onToggleFavoriteTrack,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onDeletePlaylist,
}) => {
  const missingDownloads = playlist.tracks.filter(
    (t) => !downloadedTrackKeys.has(t.trackKey)
  );
  const allDownloaded =
    playlist.tracks.length > 0 && missingDownloads.length === 0;

  return (
    <div className="pb-16">
      <header
        className="px-6 md:px-8 pt-8 pb-6 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-end justify-between gap-4"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 110% at 15% 0%, var(--accent-emerald-glow) 0%, transparent 72%)",
        }}
      >
        <div className="flex items-center gap-5">
          <PlaylistMosaicCover
            tracks={playlist.tracks}
            sizeClass="w-24 h-24 rounded-2xl"
          />
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {playlist.name}
            </h1>
            {playlist.description && (
              <p className="text-sm text-[var(--text-secondary)]">
                {playlist.description}
              </p>
            )}
            <p className="text-xs text-[var(--text-muted)] tabular-nums">
              {playlist.tracks.length}{" "}
              {playlist.tracks.length === 1 ? "Surah" : "Surahs"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={playlist.tracks.length === 0}
            onClick={() => onPlayQueue(playlist.tracks, 0)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-[var(--accent-contrast)] text-sm font-bold disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Play
          </button>

          {playlist.tracks.length > 0 &&
            (allDownloaded ? (
              <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Playlist Offline
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onDownloadTracks(missingDownloads)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-strong)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Playlist ({missingDownloads.length})
              </button>
            ))}

          <button
            type="button"
            onClick={() => onDeletePlaylist(playlist.id)}
            aria-label="Delete playlist"
            className="p-2.5 rounded-full bg-[var(--bg-elevated)] hover:bg-rose-950/60 border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="px-6 md:px-8 pt-5">
        {playlist.tracks.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              This playlist is empty.
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Open any reciter and click the + button next to a surah to add it here.
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {playlist.tracks.map((track, idx) => {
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
                  playlists={playlists}
                  onPlay={() => onPlayQueue(playlist.tracks, idx)}
                  onToggleLike={() => onToggleFavoriteTrack(track)}
                  onDownload={() => onDownloadTracks([track])}
                  onDeleteDownload={() => onDeleteDownload(track.trackKey)}
                  onAddToPlaylist={(plId) => onAddToPlaylist(plId, track)}
                  onRemoveFromPlaylist={() =>
                    onRemoveFromPlaylist(playlist.id, track.trackKey)
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
