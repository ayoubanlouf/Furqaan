import React, { useEffect, useRef } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  Heart,
  ListEnd,
  ListPlus,
  Pin,
  PinOff,
  Play,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { SURAH_BY_NUMBER } from "../data/surahs";
import { Playlist, Reciter, TrackRef } from "../types";
import { useI18n } from "../i18n";

export type ContextMenuTarget =
  | { kind: "track"; track: TrackRef }
  | { kind: "playlist"; playlist: Playlist }
  | { kind: "reciter"; reciter: Reciter; moshafId?: number };

export interface ContextMenuState {
  x: number;
  y: number;
  target: ContextMenuTarget;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  playlists: Playlist[];
  favoriteTrackKeys: Set<string>;
  downloadedTrackKeys: Set<string>;
  pinnedKeys: Set<string>;
  onClose: () => void;
  onPlayTrack: (track: TrackRef) => void;
  onPlayNext: (track: TrackRef) => void;
  onAddToQueue: (track: TrackRef) => void;
  onToggleLikeTrack: (track: TrackRef) => void;
  onDownloadTrack: (track: TrackRef) => void;
  onDeleteDownload: (trackKey: string) => void;
  onAddTrackToPlaylist: (playlistId: string, track: TrackRef) => void;
  onOpenReciter: (reciterId: number, moshafId?: number) => void;
  onPlayPlaylist: (tracks: TrackRef[]) => void;
  onMergeTracksToPlaylist: (playlistId: string, tracks: TrackRef[]) => void;
  onTogglePin: (pinKey: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onUnfollowReciter: (reciterId: number) => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  playlists,
  favoriteTrackKeys,
  downloadedTrackKeys,
  pinnedKeys,
  onClose,
  onPlayTrack,
  onPlayNext,
  onAddToQueue,
  onToggleLikeTrack,
  onDownloadTrack,
  onDeleteDownload,
  onAddTrackToPlaylist,
  onOpenReciter,
  onPlayPlaylist,
  onMergeTracksToPlaylist,
  onTogglePin,
  onDeletePlaylist,
  onUnfollowReciter,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { t } = useI18n();

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const isMobileSheet =
    typeof window !== "undefined" && window.innerWidth < 768;

  // Keep menu inside viewport on desktop
  const left = Math.min(menu.x, window.innerWidth - 248);
  const top = Math.min(menu.y, window.innerHeight - 340);

  const itemClass = isMobileSheet
    ? "w-full px-4 py-3 text-left text-sm font-medium text-[var(--text-primary)] active:bg-[var(--bg-hover)] flex items-center gap-3 cursor-pointer transition-colors"
    : "w-full px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center gap-2.5 cursor-pointer transition-colors";

  return (
    <>
      {isMobileSheet && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/55 backdrop-blur-[2px] z-[99]"
        />
      )}
      <div
        ref={menuRef}
        style={
          isMobileSheet
            ? undefined
            : { left: `${Math.max(8, left)}px`, top: `${Math.max(8, top)}px` }
        }
        className={
          isMobileSheet
            ? "fixed inset-x-0 bottom-0 pb-4 pt-2 rounded-t-3xl bg-[var(--bg-elevated)] border-t border-[var(--border-strong)] shadow-2xl z-[100] select-none max-h-[80vh] overflow-y-auto"
            : "fixed w-56 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] shadow-2xl z-[100] select-none"
        }
      >
        {isMobileSheet && (
          <div className="flex justify-center pb-2">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>
        )}
      {menu.target.kind === "track" && (() => {
        const track = menu.target.track;
        const surah = SURAH_BY_NUMBER.get(track.surahNumber);
        const isLiked = favoriteTrackKeys.has(track.trackKey);
        const isDownloaded = downloadedTrackKeys.has(track.trackKey);
        return (
          <>
            <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] mb-1">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                {surah ? `${surah.number}. ${surah.transliteration}` : `Surah ${track.surahNumber}`}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {track.reciterName}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayTrack(track);
                onClose();
              }}
              className={itemClass}
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              {t("playNow")}
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayNext(track);
                onClose();
              }}
              className={itemClass}
            >
              <ListPlus className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              {t("playNext")}
            </button>

            <button
              type="button"
              onClick={() => {
                onAddToQueue(track);
                onClose();
              }}
              className={itemClass}
            >
              <ListEnd className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              {t("addToQueue")}
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleLikeTrack(track);
                onClose();
              }}
              className={itemClass}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isLiked ? "text-[var(--accent-emerald)] fill-current" : "text-[var(--text-secondary)]"
                }`}
              />
              {isLiked ? t("removeFromLiked") : t("saveToLiked")}
            </button>

            {isDownloaded ? (
              <button
                type="button"
                onClick={() => {
                  onDeleteDownload(track.trackKey);
                  onClose();
                }}
                className={itemClass}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                Remove Offline Download
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onDownloadTrack(track);
                  onClose();
                }}
                className={itemClass}
              >
                <Download className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                Download Offline
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenReciter(track.reciterId, track.moshafId);
                onClose();
              }}
              className={itemClass}
            >
              <User className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              Go to Reciter
            </button>

            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Add to Playlist
            </div>
            {playlists.length === 0 ? (
              <div className="px-3 py-1.5 text-xs text-[var(--text-muted)]">
                No playlists yet
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto">
                {playlists.map((pl) => {
                  const has = pl.tracks.some((t) => t.trackKey === track.trackKey);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onAddTrackToPlaylist(pl.id, track);
                        onClose();
                      }}
                      className={itemClass}
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span className="truncate flex-1">{pl.name}</span>
                      {has && <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        );
      })()}

      {menu.target.kind === "playlist" && (() => {
        const pl = menu.target.playlist;
        const pinKey = `pl:${pl.id}`;
        const isPinned = pinnedKeys.has(pinKey);
        const others = playlists.filter((p) => p.id !== pl.id);
        return (
          <>
            <button
              type="button"
              onClick={() => {
                onPlayPlaylist(pl.tracks);
                onClose();
              }}
              className={itemClass}
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              Play Playlist
            </button>

            <button
              type="button"
              onClick={() => {
                onTogglePin(pinKey);
                onClose();
              }}
              className={itemClass}
            >
              {isPinned ? (
                <PinOff className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              ) : (
                <Pin className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              )}
              {isPinned ? "Unpin from Top" : "Pin to Top"}
            </button>

            {others.length > 0 && pl.tracks.length > 0 && (
              <>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Add to Another Playlist
                </div>
                <div className="max-h-32 overflow-y-auto">
                  {others.map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => {
                        onMergeTracksToPlaylist(other.id, pl.tracks);
                        onClose();
                      }}
                      className={itemClass}
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span className="truncate flex-1">{other.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <button
              type="button"
              onClick={() => {
                onDeletePlaylist(pl.id);
                onClose();
              }}
              className={`${itemClass} text-rose-400`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Playlist
            </button>
          </>
        );
      })()}

      {menu.target.kind === "reciter" && (() => {
        const recTarget = menu.target as Extract<ContextMenuTarget, { kind: "reciter" }>;
        const rec = recTarget.reciter;
        const pinKey = `rec:${rec.id}`;
        const isPinned = pinnedKeys.has(pinKey);
        const primary =
          (recTarget.moshafId
            ? rec.moshaf.find((m) => m.id === recTarget.moshafId)
            : undefined) ?? rec.moshaf[0];
        const tracks: TrackRef[] = primary
          ? primary.surahList.map((s) => ({
              trackKey: `${rec.id}:${primary.id}:${s}`,
              reciterId: rec.id,
              reciterName: rec.name,
              moshafId: primary.id,
              moshafName: primary.name,
              surahNumber: s,
              serverUrl: primary.server,
            }))
          : [];
        return (
          <>
            <button
              type="button"
              onClick={() => {
                onPlayPlaylist(tracks);
                onClose();
              }}
              className={itemClass}
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              Play Reciter
            </button>

            <button
              type="button"
              onClick={() => {
                onTogglePin(pinKey);
                onClose();
              }}
              className={itemClass}
            >
              {isPinned ? (
                <PinOff className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
              ) : (
                <Pin className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              )}
              {isPinned ? "Unpin from Top" : "Pin to Top"}
            </button>

            {playlists.length > 0 && tracks.length > 0 && (
              <>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Add All Surahs to Playlist
                </div>
                <div className="max-h-32 overflow-y-auto">
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        onMergeTracksToPlaylist(pl.id, tracks);
                        onClose();
                      }}
                      className={itemClass}
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span className="truncate flex-1">{pl.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <button
              type="button"
              onClick={() => {
                onUnfollowReciter(rec.id);
                onClose();
              }}
              className={`${itemClass} text-rose-400`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Unfollow Reciter
            </button>
          </>
        );
      })()}
      </div>
    </>
  );
};
