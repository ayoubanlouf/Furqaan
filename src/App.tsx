import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CreatePlaylistDialog } from "./components/CreatePlaylistDialog";
import { PlayerBar } from "./components/PlayerBar";
import { QueueDrawer } from "./components/QueueDrawer";
import { Sidebar } from "./components/Sidebar";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { fetchRecitersCatalog } from "./services/mp3quran";
import {
  cancelAllDownloads,
  dbAddTrackToPlaylist,
  dbCreatePlaylist,
  dbDeleteDownload,
  dbDeleteMoshafDownloads,
  dbDeletePlaylist,
  dbGetState,
  dbRemoveTrackFromPlaylist,
  dbToggleFavoriteReciter,
  dbToggleFavoriteTrack,
  downloadTracks,
  listenDownloadProgress,
} from "./services/tauriBridge";
import {
  AppDbState,
  DownloadProgressEvent,
  Reciter,
  TrackRef,
  ViewPage,
} from "./types";
import { DownloadsView } from "./views/DownloadsView";
import { HomeView } from "./views/HomeView";
import { LibraryView } from "./views/LibraryView";
import { PlaylistView } from "./views/PlaylistView";
import { ReciterView } from "./views/ReciterView";
import { SearchView } from "./views/SearchView";

export function App() {
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [dbState, setDbState] = useState<AppDbState>({
    downloads: [],
    playlists: [],
    favoriteReciterIds: [],
    favoriteTracks: [],
    history: [],
  });

  const [navStack, setNavStack] = useState<ViewPage[]>([{ kind: "home" }]);
  const [navIndex, setNavIndex] = useState(0);
  const [offlineMode, setOfflineMode] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [downloadProgressMap, setDownloadProgressMap] = useState<
    Map<string, DownloadProgressEvent>
  >(() => new Map());
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activeView = navStack[navIndex] ?? { kind: "home" };

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [navIndex, navStack]);

  const navigate = useCallback(
    (view: ViewPage) => {
      setNavStack((prev) => {
        const sliced = prev.slice(0, navIndex + 1);
        return [...sliced, view];
      });
      setNavIndex((i) => i + 1);
    },
    [navIndex]
  );

  const goBack = () => setNavIndex((i) => Math.max(0, i - 1));
  const goForward = () =>
    setNavIndex((i) => Math.min(navStack.length - 1, i + 1));

  const refreshDb = useCallback(async () => {
    try {
      const state = await dbGetState();
      setDbState(state);
    } catch {
      // ignore initial db errors in browser
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const list = await fetchRecitersCatalog();
      setReciters(list);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : "Failed to load reciters"
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    refreshDb();
  }, [loadCatalog, refreshDb]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    listenDownloadProgress((evt) => {
      setDownloadProgressMap((prev) => {
        const next = new Map(prev);
        if (evt.status === "completed" || evt.status === "cancelled") {
          next.delete(evt.trackKey);
        } else {
          next.set(evt.trackKey, evt);
        }
        return next;
      });
      if (evt.status === "completed") {
        refreshDb();
      }
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      unlisten?.();
    };
  }, [refreshDb]);

  const downloadsMap = useMemo(
    () => new Map(dbState.downloads.map((d) => [d.trackKey, d])),
    [dbState.downloads]
  );
  const downloadedTrackKeys = useMemo(
    () => new Set(dbState.downloads.map((d) => d.trackKey)),
    [dbState.downloads]
  );
  const favoriteTrackKeys = useMemo(
    () => new Set(dbState.favoriteTracks.map((t) => t.trackKey)),
    [dbState.favoriteTracks]
  );
  const favoriteReciterSet = useMemo(
    () => new Set(dbState.favoriteReciterIds),
    [dbState.favoriteReciterIds]
  );

  const player = useAudioPlayer(downloadsMap, refreshDb);

  const activeDownloadsCount = useMemo(() => {
    let count = 0;
    for (const p of downloadProgressMap.values()) {
      if (p.status === "queued" || p.status === "downloading") count++;
    }
    return count;
  }, [downloadProgressMap]);

  const handleCreatePlaylist = async (name: string, description: string) => {
    const id = `pl-${Date.now()}`;
    await dbCreatePlaylist(id, name, description);
    await refreshDb();
    navigate({ kind: "playlist", playlistId: id });
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    await dbDeletePlaylist(playlistId);
    await refreshDb();
    navigate({ kind: "library" });
  };

  const handleAddToPlaylist = async (playlistId: string, track: TrackRef) => {
    await dbAddTrackToPlaylist(playlistId, track);
    await refreshDb();
  };

  const handleRemoveFromPlaylist = async (
    playlistId: string,
    trackKey: string
  ) => {
    await dbRemoveTrackFromPlaylist(playlistId, trackKey);
    await refreshDb();
  };

  const handleToggleFavoriteReciter = async (reciterId: number) => {
    await dbToggleFavoriteReciter(reciterId);
    await refreshDb();
  };

  const handleToggleFavoriteTrack = async (track: TrackRef) => {
    await dbToggleFavoriteTrack(track);
    await refreshDb();
  };

  const handleDeleteDownload = async (trackKey: string) => {
    await dbDeleteDownload(trackKey);
    await refreshDb();
  };

  const handleDeleteMoshafDownloads = async (
    reciterId: number,
    moshafId: number
  ) => {
    await dbDeleteMoshafDownloads(reciterId, moshafId);
    await refreshDb();
  };

  const currentReciter =
    activeView.kind === "reciter"
      ? reciters.find((r) => r.id === activeView.reciterId) ?? null
      : null;

  const currentPlaylist =
    activeView.kind === "playlist"
      ? dbState.playlists.find((p) => p.id === activeView.playlistId) ?? null
      : null;

  const favoriteReciters = useMemo(
    () => reciters.filter((r) => favoriteReciterSet.has(r.id)),
    [favoriteReciterSet, reciters]
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Main Workspace: Sidebar + Content + Optional Queue Drawer */}
      <div className="flex-1 min-h-0 flex">
        <Sidebar
          activeView={activeView}
          onNavigate={navigate}
          playlists={dbState.playlists}
          activeDownloadsCount={activeDownloadsCount}
          offlineMode={offlineMode}
          onToggleOfflineMode={() => setOfflineMode((o) => !o)}
          onOpenCreatePlaylist={() => setCreatePlaylistOpen(true)}
        />

        <main className="flex-1 min-w-0 h-full flex flex-col bg-[var(--bg-canvas)]">
          {/* Top Navigation Bar */}
          <header className="h-14 shrink-0 px-6 flex items-center justify-between border-b border-[var(--border-subtle)] glass-surface z-20">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goBack}
                disabled={navIndex === 0}
                aria-label="Go back"
                className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={navIndex >= navStack.length - 1}
                aria-label="Go forward"
                className="w-8 h-8 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {reciters.length > 0 && `${reciters.length} Reciters · 114 Surahs`}
            </div>
          </header>

          {/* Scrollable View Body */}
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
            {activeView.kind === "home" && (
              <HomeView
                reciters={reciters}
                loading={catalogLoading}
                error={catalogError}
                history={dbState.history}
                favoriteReciterIds={dbState.favoriteReciterIds}
                offlineMode={offlineMode}
                downloadedTrackKeys={downloadedTrackKeys}
                onRetryLoad={loadCatalog}
                onOpenReciter={(reciterId, moshafId) =>
                  navigate({ kind: "reciter", reciterId, moshafId })
                }
                onPlayTrack={player.playQueue}
                onGoSearch={() => navigate({ kind: "search" })}
              />
            )}

            {activeView.kind === "search" && (
              <SearchView
                reciters={reciters}
                onOpenReciter={(reciterId) =>
                  navigate({ kind: "reciter", reciterId })
                }
                onPlayTrack={(q, idx) => player.playQueue(q, idx)}
              />
            )}

            {activeView.kind === "reciter" && currentReciter && (
              <ReciterView
                reciter={currentReciter}
                initialMoshafId={activeView.moshafId}
                isFavoriteReciter={favoriteReciterSet.has(currentReciter.id)}
                favoriteTrackKeys={favoriteTrackKeys}
                downloadedTrackKeys={downloadedTrackKeys}
                downloadProgressMap={downloadProgressMap}
                playlists={dbState.playlists}
                currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                isPlaying={player.state.isPlaying}
                onToggleFavoriteReciter={() =>
                  handleToggleFavoriteReciter(currentReciter.id)
                }
                onPlayQueue={(q, idx) => player.playQueue(q, idx)}
                onToggleFavoriteTrack={handleToggleFavoriteTrack}
                onDownloadTracks={downloadTracks}
                onDeleteDownload={handleDeleteDownload}
                onDeleteMoshafDownloads={handleDeleteMoshafDownloads}
                onCancelDownloads={cancelAllDownloads}
                onAddToPlaylist={handleAddToPlaylist}
              />
            )}

            {activeView.kind === "playlist" && currentPlaylist && (
              <PlaylistView
                playlist={currentPlaylist}
                playlists={dbState.playlists}
                favoriteTrackKeys={favoriteTrackKeys}
                downloadedTrackKeys={downloadedTrackKeys}
                downloadProgressMap={downloadProgressMap}
                currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                isPlaying={player.state.isPlaying}
                onPlayQueue={(q, idx) => player.playQueue(q, idx)}
                onDownloadTracks={downloadTracks}
                onDeleteDownload={handleDeleteDownload}
                onToggleFavoriteTrack={handleToggleFavoriteTrack}
                onAddToPlaylist={handleAddToPlaylist}
                onRemoveFromPlaylist={handleRemoveFromPlaylist}
                onDeletePlaylist={handleDeletePlaylist}
              />
            )}

            {activeView.kind === "library" && (
              <LibraryView
                playlists={dbState.playlists}
                favoriteReciters={favoriteReciters}
                favoriteTracks={dbState.favoriteTracks}
                favoriteTrackKeys={favoriteTrackKeys}
                downloadedTrackKeys={downloadedTrackKeys}
                downloadProgressMap={downloadProgressMap}
                currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                isPlaying={player.state.isPlaying}
                onOpenPlaylist={(playlistId) =>
                  navigate({ kind: "playlist", playlistId })
                }
                onOpenCreatePlaylist={() => setCreatePlaylistOpen(true)}
                onOpenReciter={(reciterId) =>
                  navigate({ kind: "reciter", reciterId })
                }
                onPlayQueue={(q, idx) => player.playQueue(q, idx)}
                onDownloadTracks={downloadTracks}
                onDeleteDownload={handleDeleteDownload}
                onToggleFavoriteTrack={handleToggleFavoriteTrack}
                onAddToPlaylist={handleAddToPlaylist}
              />
            )}

            {activeView.kind === "downloads" && (
              <DownloadsView
                downloads={dbState.downloads}
                reciters={reciters}
                downloadProgressMap={downloadProgressMap}
                onCancelAll={cancelAllDownloads}
                onPlayQueue={(q, idx) => player.playQueue(q, idx)}
                onOpenReciter={(reciterId, moshafId) =>
                  navigate({ kind: "reciter", reciterId, moshafId })
                }
                onDeleteDownload={handleDeleteDownload}
                onDeleteMoshafDownloads={handleDeleteMoshafDownloads}
              />
            )}
          </div>
        </main>

        <QueueDrawer
          open={showQueue}
          queue={player.state.queue}
          queueIndex={player.state.queueIndex}
          onClose={() => setShowQueue(false)}
          onPlayAt={(idx) => player.playQueue(player.state.queue, idx)}
        />
      </div>

      {/* Persistent Bottom Player */}
      <PlayerBar
        player={player.state}
        isCurrentLiked={
          player.state.currentTrack
            ? favoriteTrackKeys.has(player.state.currentTrack.trackKey)
            : false
        }
        isCurrentDownloaded={
          player.state.currentTrack
            ? downloadedTrackKeys.has(player.state.currentTrack.trackKey)
            : false
        }
        showQueue={showQueue}
        onTogglePlay={player.togglePlayPause}
        onNext={player.playNext}
        onPrev={player.playPrev}
        onSeek={player.seekTo}
        onVolumeChange={player.changeVolume}
        onToggleMute={player.toggleMute}
        onPlaybackRateChange={player.changePlaybackRate}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeat}
        onToggleLike={handleToggleFavoriteTrack}
        onOpenReciter={(reciterId, moshafId) =>
          navigate({ kind: "reciter", reciterId, moshafId })
        }
        onToggleQueue={() => setShowQueue((q) => !q)}
      />

      <CreatePlaylistDialog
        open={createPlaylistOpen}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreate={handleCreatePlaylist}
      />
    </div>
  );
}

export default App;
