import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ContextMenu,
  ContextMenuState,
  ContextMenuTarget,
} from "./components/ContextMenu";
import { CreatePlaylistDialog } from "./components/CreatePlaylistDialog";
import { NowPlayingPanel } from "./components/NowPlayingPanel";
import { PlayerBar } from "./components/PlayerBar";
import { MobileBottomNav } from "./components/MobileBottomNav";
import {
  MobileMiniPlayer,
  MobileNowPlayingSheet,
} from "./components/MobileNowPlayingSheet";
import { SettingsDialog, SystemSettings } from "./components/SettingsDialog";
import { Sidebar } from "./components/Sidebar";
import { ToastContainer, ToastMessage } from "./components/ToastContainer";
import { TopBar } from "./components/TopBar";
import { UpdateDialog } from "./components/UpdateDialog";
import { applyTheme, loadSavedTheme, ThemeConfig } from "./data/themes";
import { getReciterPhotoUrl } from "./data/reciterPhotos";
import { SURAH_BY_NUMBER } from "./data/surahs";
import { useAudioPlayer } from "./hooks/useAudioPlayer";
import { fetchRecitersCatalog } from "./services/mp3quran";
import {
  cancelAllDownloads,
  checkForAppUpdate,
  isAndroidTauri,
  isTauriRuntime,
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
  setDiscordRpcEnabled,
  setMinimizeToTray,
  syncAutostartSetting,
  updateDiscordPresence,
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

const SYSTEM_SETTINGS_KEY = "furqaan_system_settings_v1";
const PANEL_WIDTHS_KEY = "furqaan_panel_widths_v1";
const PINNED_KEY = "furqaan_pinned_v1";

function loadSystemSettings(): SystemSettings {
  try {
    const raw = localStorage.getItem(SYSTEM_SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SystemSettings>;
      return {
        launchOnStartup: p.launchOnStartup ?? true,
        minimizeToTray: p.minimizeToTray ?? true,
        discordRpc: p.discordRpc ?? true,
        autoCheckUpdates: p.autoCheckUpdates ?? true,
        autoInstallUpdates: p.autoInstallUpdates ?? false,
      };
    }
  } catch {
    // ignore
  }
  return {
    launchOnStartup: true,
    minimizeToTray: true,
    discordRpc: true,
    autoCheckUpdates: true,
    autoInstallUpdates: false,
  };
}

function loadPanelWidths(): { left: number; right: number } {
  try {
    const raw = localStorage.getItem(PANEL_WIDTHS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { left?: number; right?: number };
      return {
        left: Math.min(380, Math.max(200, p.left ?? 260)),
        right: Math.min(420, Math.max(260, p.right ?? 310)),
      };
    }
  } catch {
    // ignore
  }
  return { left: 260, right: 310 };
}

function loadPinnedKeys(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    // ignore
  }
  return [];
}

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
  const [globalQuery, setGlobalQuery] = useState("");
  const [topSearchFocused, setTopSearchFocused] = useState(false);
  const [offlineMode, setOfflineMode] = useState(
    () => typeof navigator !== "undefined" && !navigator.onLine
  );
  const [rightPanelOpen, setRightPanelOpen] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 1100
  );
  const [panelWidths, setPanelWidths] = useState(loadPanelWidths);
  const [pinnedList, setPinnedList] = useState<string[]>(loadPinnedKeys);
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeConfig>(() => loadSavedTheme());
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(
    loadSystemSettings
  );
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateDownloadPct, setUpdateDownloadPct] = useState<number | null>(null);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<{
    version: string;
    notes?: string;
    install: (onProgress?: (pct: number) => void) => Promise<void>;
  } | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  const [mobilePlayerOpen, setMobilePlayerOpen] = useState(false);
  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [downloadProgressMap, setDownloadProgressMap] = useState<
    Map<string, DownloadProgressEvent>
  >(() => new Map());
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const activeView = navStack[navIndex] ?? { kind: "home" };
  const pinnedKeys = useMemo(() => new Set(pinnedList), [pinnedList]);

  const pushToast = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(SYSTEM_SETTINGS_KEY, JSON.stringify(systemSettings));
    } catch {
      // ignore
    }
    syncAutostartSetting(systemSettings.launchOnStartup);
    setMinimizeToTray(systemSettings.minimizeToTray);
    setDiscordRpcEnabled(systemSettings.discordRpc);
  }, [systemSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(PANEL_WIDTHS_KEY, JSON.stringify(panelWidths));
    } catch {
      // ignore
    }
  }, [panelWidths]);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_KEY, JSON.stringify(pinnedList));
    } catch {
      // ignore
    }
  }, [pinnedList]);

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setViewportWidth(w);
      if (w < 1100) {
        setRightPanelOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onOffline = () => {
      setOfflineMode(true);
      pushToast("No internet connection — switched to Offline Mode");
    };
    const onOnline = () => {
      pushToast("Internet connection restored");
    };
    const onFocus = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setOfflineMode(true);
      }
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", onFocus);
    };
  }, [pushToast]);

  const offlineCheckInFlightRef = useRef(false);
  const offlineModeRef = useRef(offlineMode);
  offlineModeRef.current = offlineMode;

  const checkAndEnableOfflineIfDisconnected = useCallback(async () => {
    if (offlineModeRef.current || offlineCheckInFlightRef.current) return;
    offlineCheckInFlightRef.current = true;
    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!offlineModeRef.current) {
          offlineModeRef.current = true;
          setOfflineMode(true);
          pushToast("No internet connection — switched to Offline Mode");
        }
        return;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        "https://www.mp3quran.net/api/v3/reciters?language=eng",
        { method: "HEAD", cache: "no-store", signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) throw new Error("Offline");
    } catch {
      if (!offlineModeRef.current) {
        offlineModeRef.current = true;
        setOfflineMode(true);
        pushToast("No internet connection — switched to Offline Mode");
      }
    } finally {
      offlineCheckInFlightRef.current = false;
    }
  }, [pushToast]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [navIndex, navStack]);

  const formatUpdateError = (err: unknown): string => {
    const raw = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase();
    if (
      raw.includes("network") ||
      raw.includes("timeout") ||
      raw.includes("timed out") ||
      raw.includes("dns") ||
      raw.includes("connect") ||
      raw.includes("failed to fetch") ||
      raw.includes("error sending request") ||
      raw.includes("offline")
    ) {
      return "Unable to reach the update server. Check your internet connection and try again.";
    }
    if (raw.includes("signature") || raw.includes("verify") || raw.includes("pubkey")) {
      return "Could not verify the update package. Please download the latest version from our website.";
    }
    if (raw.includes("404") || raw.includes("json") || raw.includes("release") || raw.includes("parse")) {
      return "Update information is temporarily unavailable. Please try again later.";
    }
    return "Could not check for updates right now. Please try again later.";
  };

  const handleCheckForUpdates = useCallback(
    async (silent = false) => {
      setCheckingUpdate(true);
      try {
        const res = await checkForAppUpdate();
        if (res.available && res.version && res.install) {
          setCheckingUpdate(false);
          if (silent && systemSettings.autoInstallUpdates) {
            setInstallingUpdate(true);
            setUpdateDownloadPct(0);
            setUpdateStatus(`Downloading & installing v${res.version}...`);
            pushToast(`Furqaan v${res.version} available — downloading & installing...`);
            await res.install((pct) => setUpdateDownloadPct(pct));
          } else {
            setUpdateStatus(`Update v${res.version} is available.`);
            setAvailableUpdate({
              version: res.version,
              notes: res.notes,
              install: res.install,
            });
            setUpdateDialogOpen(true);
          }
        } else {
          setUpdateStatus("You are on the latest version.");
          if (!silent) pushToast("Furqaan is up to date");
        }
      } catch (err) {
        const friendly = formatUpdateError(err);
        setUpdateStatus(friendly);
        if (!silent) pushToast(friendly);
      } finally {
        setCheckingUpdate(false);
        setInstallingUpdate(false);
      }
    },
    [pushToast, systemSettings.autoInstallUpdates]
  );

  const handleInstallAvailableUpdate = useCallback(async () => {
    if (!availableUpdate) return;
    setInstallingUpdate(true);
    setUpdateDownloadPct(0);
    setUpdateStatus(`Downloading & installing v${availableUpdate.version}...`);
    try {
      await availableUpdate.install((pct) => setUpdateDownloadPct(pct));
      setUpdateDialogOpen(false);
      setAvailableUpdate(null);
    } catch (err) {
      const friendly = formatUpdateError(err);
      setUpdateStatus(friendly);
      pushToast(friendly);
    } finally {
      setInstallingUpdate(false);
      setUpdateDownloadPct(null);
    }
  }, [availableUpdate, pushToast]);

  useEffect(() => {
    if (systemSettings.autoCheckUpdates) {
      handleCheckForUpdates(true);
    }
  }, [handleCheckForUpdates, systemSettings.autoCheckUpdates]);

  const startResize = (side: "left" | "right") => (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = side === "left" ? panelWidths.left : panelWidths.right;

    const onMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startX;
      setPanelWidths((prev) => {
        if (side === "left") {
          return { ...prev, left: Math.min(380, Math.max(200, startWidth + dx)) };
        }
        return { ...prev, right: Math.min(420, Math.max(260, startWidth - dx)) };
      });
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const navIndexRef = useRef(0);
  navIndexRef.current = navIndex;

  useEffect(() => {
    if (isTauriRuntime()) return;
    const onPopState = () => {
      if (navIndexRef.current > 0) {
        setGlobalQuery("");
        setNavIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback(
    (view: ViewPage) => {
      if (view.kind !== "search") {
        setGlobalQuery("");
      }
      if (!isTauriRuntime()) {
        window.history.pushState({ furqaanNav: true }, "");
      }
      setNavStack((prev) => {
        const sliced = prev.slice(0, navIndex + 1);
        return [...sliced, view];
      });
      setNavIndex((i) => i + 1);
    },
    [navIndex]
  );

  const goBack = () => {
    setGlobalQuery("");
    setNavIndex((i) => Math.max(0, i - 1));
  };
  const goForward = () => {
    setGlobalQuery("");
    setNavIndex((i) => Math.min(navStack.length - 1, i + 1));
  };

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

  const lastDownloadErrToastRef = useRef<number>(0);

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
      } else if (evt.status === "error") {
        const now = Date.now();
        if (now - lastDownloadErrToastRef.current > 4000) {
          lastDownloadErrToastRef.current = now;
          pushToast(
            evt.error ? `Download failed: ${evt.error}` : "Download failed"
          );
        }
      }
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      unlisten?.();
    };
  }, [pushToast, refreshDb]);

  const downloadsMap = useMemo(
    () => new Map(dbState.downloads.map((d) => [d.trackKey, d])),
    [dbState.downloads]
  );
  const downloadedTrackKeys = useMemo(
    () => new Set(dbState.downloads.map((d) => d.trackKey)),
    [dbState.downloads]
  );
  const downloadsTotalBytes = useMemo(
    () => dbState.downloads.reduce((acc, d) => acc + d.sizeBytes, 0),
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

  const player = useAudioPlayer(
    downloadsMap,
    refreshDb,
    checkAndEnableOfflineIfDisconnected,
    offlineMode
  );

  // Sync Discord Rich Presence with current playback
  useEffect(() => {
    if (!systemSettings.discordRpc) return;
    const track = player.state.currentTrack;
    if (!track) {
      updateDiscordPresence({
        surahTitle: "",
        reciterLine: "",
        largeImage: "furqaan_logo",
        elapsedSecs: 0,
        durationSecs: 0,
        isPlaying: false,
      });
      return;
    }
    const surah = SURAH_BY_NUMBER.get(track.surahNumber);
    const localPhoto = getReciterPhotoUrl(track.reciterId);
    const largeImage = localPhoto
      ? `https://raw.githubusercontent.com/ayoubanlouf/Furqaan/main/public${localPhoto}`
      : "furqaan_logo";

    updateDiscordPresence({
      surahTitle: surah
        ? `Surah ${surah.transliteration} (${surah.number})`
        : `Surah ${track.surahNumber}`,
      reciterLine: `${track.reciterName} · ${track.moshafName}`,
      largeImage,
      elapsedSecs: player.state.currentTime,
      durationSecs: player.state.duration,
      isPlaying: player.state.isPlaying,
    });
  }, [
    player.state.currentTrack,
    player.state.isPlaying,
    player.state.duration,
    systemSettings.discordRpc,
  ]);

  const activeDownloadsCount = useMemo(() => {
    let count = 0;
    for (const p of downloadProgressMap.values()) {
      if (p.status === "queued" || p.status === "downloading") count++;
    }
    return count;
  }, [downloadProgressMap]);

  const handleOpenContextMenu = useCallback(
    (x: number, y: number, target: ContextMenuTarget) => {
      setContextMenu({ x, y, target });
    },
    []
  );

  const handleTogglePin = useCallback(
    (pinKey: string) => {
      const exists = pinnedKeys.has(pinKey);
      pushToast(exists ? "Unpinned from top" : "Pinned to top");
      setPinnedList((prev) =>
        prev.includes(pinKey) ? prev.filter((k) => k !== pinKey) : [pinKey, ...prev]
      );
    },
    [pinnedKeys, pushToast]
  );

  const handleCreatePlaylist = async (name: string, description: string) => {
    const id = `pl-${Date.now()}`;
    await dbCreatePlaylist(id, name, description);
    await refreshDb();
    pushToast(`Created playlist "${name}"`);
    navigate({ kind: "playlist", playlistId: id });
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    await dbDeletePlaylist(playlistId);
    await refreshDb();
    pushToast("Playlist deleted");
    navigate({ kind: "library", tab: "playlists" });
  };

  const handleAddToPlaylist = async (playlistId: string, track: TrackRef) => {
    await dbAddTrackToPlaylist(playlistId, track);
    await refreshDb();
    const pl = dbState.playlists.find((p) => p.id === playlistId);
    pushToast(`Added to ${pl?.name ?? "playlist"}`);
  };

  const handleMergeTracksToPlaylist = async (
    playlistId: string,
    tracks: TrackRef[]
  ) => {
    const pl = dbState.playlists.find((p) => p.id === playlistId);
    const existing = new Set(pl?.tracks.map((t) => t.trackKey) ?? []);
    let added = 0;
    for (const t of tracks) {
      if (!existing.has(t.trackKey)) {
        await dbAddTrackToPlaylist(playlistId, t);
        existing.add(t.trackKey);
        added++;
      }
    }
    await refreshDb();
    pushToast(
      added > 0
        ? `Added ${added} new surah(s) to ${pl?.name ?? "playlist"}`
        : `All surahs already in ${pl?.name ?? "playlist"}`
    );
  };

  const handleRemoveFromPlaylist = async (
    playlistId: string,
    trackKey: string
  ) => {
    await dbRemoveTrackFromPlaylist(playlistId, trackKey);
    await refreshDb();
    pushToast("Removed from playlist");
  };

  const handleToggleFavoriteReciter = async (reciterId: number) => {
    const nowLiked = await dbToggleFavoriteReciter(reciterId);
    await refreshDb();
    pushToast(nowLiked ? "Added to Followed Reciters" : "Unfollowed reciter");
  };

  const handleToggleFavoriteTrack = async (track: TrackRef) => {
    const nowLiked = await dbToggleFavoriteTrack(track);
    await refreshDb();
    pushToast(nowLiked ? "Saved to Liked Surahs" : "Removed from Liked Surahs");
  };

  const handleDownloadTracks = async (tracks: TrackRef[]) => {
    if (tracks.length === 0) return;
    pushToast(
      tracks.length === 1
        ? "Downloading surah..."
        : `Queued ${tracks.length} surahs for download`
    );
    try {
      await downloadTracks(tracks);
    } catch (err) {
      pushToast(
        err instanceof Error ? `Download failed: ${err.message}` : "Download failed"
      );
    }
  };

  const handleDeleteDownload = async (trackKey: string) => {
    await dbDeleteDownload(trackKey);
    await refreshDb();
    pushToast("Removed offline file");
  };

  const handleDeleteMoshafDownloads = async (
    reciterId: number,
    moshafId: number
  ) => {
    await dbDeleteMoshafDownloads(reciterId, moshafId);
    await refreshDb();
    pushToast("Cleared offline recitation");
  };

  const handleToggleOfflineMode = useCallback(async () => {
    if (!offlineMode) {
      setOfflineMode(true);
      pushToast("Offline Mode enabled");
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      pushToast("No internet connection — staying in Offline Mode");
      return;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        "https://www.mp3quran.net/api/v3/reciters?language=eng",
        { method: "HEAD", cache: "no-store", signal: controller.signal }
      );
      clearTimeout(timer);
      if (!res.ok) throw new Error("Offline");
      setOfflineMode(false);
      pushToast("Back online");
      if (reciters.length === 0) {
        loadCatalog();
      }
    } catch {
      pushToast("Still offline — cannot disable Offline Mode");
    }
  }, [loadCatalog, offlineMode, pushToast, reciters.length]);

  const currentReciter =
    activeView.kind === "reciter"
      ? reciters.find((r) => r.id === activeView.reciterId) ?? null
      : null;

  const playingReciter = useMemo(() => {
    const t = player.state.currentTrack;
    if (!t) return null;
    return reciters.find((r) => r.id === t.reciterId) ?? null;
  }, [player.state.currentTrack, reciters]);

  const currentPlaylist =
    activeView.kind === "playlist"
      ? dbState.playlists.find((p) => p.id === activeView.playlistId) ?? null
      : null;

  const favoriteReciters = useMemo(
    () => reciters.filter((r) => favoriteReciterSet.has(r.id)),
    [favoriteReciterSet, reciters]
  );

  return (
    <div
      onContextMenu={(e) => {
        const el = e.target as HTMLElement | null;
        if (
          el &&
          (el.tagName === "INPUT" ||
            el.tagName === "TEXTAREA" ||
            el.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setContextMenu(null);
      }}
      className="h-screen supports-[height:100dvh]:h-[100dvh] w-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden"
    >
      <TopBar
        canGoBack={navIndex > 0}
        canGoForward={navIndex < navStack.length - 1}
        activeView={activeView}
        globalQuery={globalQuery}
        offlineMode={offlineMode}
        activeDownloadsCount={activeDownloadsCount}
        hasAvailableUpdate={Boolean(availableUpdate)}
        installingUpdate={installingUpdate}
        updateDownloadPct={updateDownloadPct}
        rightPanelOpen={rightPanelOpen}
        onBack={goBack}
        onForward={goForward}
        onNavigate={navigate}
        onGlobalQueryChange={setGlobalQuery}
        onSearchFocusChange={setTopSearchFocused}
        onToggleOfflineMode={handleToggleOfflineMode}
        onToggleRightPanel={() => setRightPanelOpen((o) => !o)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenUpdateDialog={() => setUpdateDialogOpen(true)}
      />

      {/* Resizable 3-Column Bento Workspace (adapts cleanly for Tablet & Mobile) */}
      <div className="flex-1 min-h-0 px-2 md:px-2.5 flex relative">
        {!isMobile && (
          <>
            <Sidebar
              width={isTablet ? Math.min(240, panelWidths.left) : panelWidths.left}
              activeView={activeView}
              onNavigate={navigate}
              playlists={dbState.playlists}
              favoriteReciters={favoriteReciters}
              favoriteTracks={dbState.favoriteTracks}
              downloadsCount={dbState.downloads.length}
              pinnedKeys={pinnedKeys}
              currentTrack={player.state.currentTrack}
              isPlaying={player.state.isPlaying}
              history={dbState.history}
              onOpenCreatePlaylist={() => setCreatePlaylistOpen(true)}
              onPlayQueue={(q, idx, secs) => player.playQueue(q, idx, secs)}
              onTogglePlayPause={player.togglePlayPause}
              onOpenContextMenu={handleOpenContextMenu}
            />

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize library panel"
              onMouseDown={startResize("left")}
              className="w-2.5 shrink-0 cursor-col-resize flex items-center justify-center group"
            >
              <div className="w-[2px] h-12 rounded-full bg-transparent group-hover:bg-[var(--accent-emerald)]/60 transition-colors" />
            </div>
          </>
        )}

        <main
          className="flex-1 min-w-0 h-full bento-panel flex flex-col overflow-hidden"
          style={
            isMobile
              ? {
                  borderBottomLeftRadius: 0,
                  borderBottomRightRadius: 0,
                  borderBottomWidth: 0,
                }
              : undefined
          }
        >
          <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
            <motion.div
              key={`${activeView.kind}-${
                activeView.kind === "reciter"
                  ? activeView.reciterId
                  : activeView.kind === "playlist"
                  ? activeView.playlistId
                  : activeView.kind === "library"
                  ? activeView.tab ?? "playlists"
                  : ""
              }`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
              className={isMobile && player.state.currentTrack ? "pb-24" : undefined}
            >
              {activeView.kind === "home" && (
                <HomeView
                  reciters={reciters}
                  loading={catalogLoading}
                  error={catalogError}
                  history={dbState.history}
                  favoriteReciterIds={dbState.favoriteReciterIds}
                  offlineMode={offlineMode}
                  downloadedTrackKeys={downloadedTrackKeys}
                  currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                  isPlaying={player.state.isPlaying}
                  onRetryLoad={loadCatalog}
                  onOpenReciter={(reciterId, moshafId) =>
                    navigate({ kind: "reciter", reciterId, moshafId })
                  }
                  onToggleFavoriteReciter={handleToggleFavoriteReciter}
                  onPlayTrack={player.playQueue}
                  onTogglePlayPause={player.togglePlayPause}
                  onGoSearch={() => navigate({ kind: "search" })}
                  onOpenContextMenu={handleOpenContextMenu}
                />
              )}

              {activeView.kind === "search" && (
                <SearchView
                  reciters={reciters}
                  query={globalQuery}
                  favoriteReciterIds={dbState.favoriteReciterIds}
                  onOpenReciter={(reciterId, moshafId) =>
                    navigate({ kind: "reciter", reciterId, moshafId })
                  }
                  onToggleFavoriteReciter={handleToggleFavoriteReciter}
                  onPlayTrack={(q, idx) => player.playQueue(q, idx)}
                  onOpenContextMenu={handleOpenContextMenu}
                />
              )}

              {activeView.kind === "reciter" && currentReciter && (
                <ReciterView
                  reciter={currentReciter}
                  initialMoshafId={activeView.moshafId}
                  externalFilter={globalQuery}
                  isMobileSearchActive={
                    isMobile && (topSearchFocused || globalQuery.trim().length > 0)
                  }
                  isFavoriteReciter={favoriteReciterSet.has(currentReciter.id)}
                  favoriteTrackKeys={favoriteTrackKeys}
                  downloadedTrackKeys={downloadedTrackKeys}
                  downloadProgressMap={downloadProgressMap}
                  history={dbState.history}
                  currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                  isPlaying={player.state.isPlaying}
                  onToggleFavoriteReciter={() =>
                    handleToggleFavoriteReciter(currentReciter.id)
                  }
                  onPlayQueue={(q, idx, secs) => player.playQueue(q, idx, secs)}
                  onTogglePlayPause={player.togglePlayPause}
                  onToggleFavoriteTrack={handleToggleFavoriteTrack}
                  onDownloadTracks={handleDownloadTracks}
                  onDeleteDownload={handleDeleteDownload}
                  onDeleteMoshafDownloads={handleDeleteMoshafDownloads}
                  onCancelDownloads={cancelAllDownloads}
                  onOpenContextMenu={handleOpenContextMenu}
                />
              )}

              {activeView.kind === "playlist" && currentPlaylist && (
                <PlaylistView
                  playlist={currentPlaylist}
                  searchQuery={globalQuery}
                  isMobileSearchActive={
                    isMobile && (topSearchFocused || globalQuery.trim().length > 0)
                  }
                  favoriteTrackKeys={favoriteTrackKeys}
                  downloadedTrackKeys={downloadedTrackKeys}
                  downloadProgressMap={downloadProgressMap}
                  history={dbState.history}
                  currentTrackKey={player.state.currentTrack?.trackKey ?? null}
                  isPlaying={player.state.isPlaying}
                  onPlayQueue={(q, idx, secs) => player.playQueue(q, idx, secs)}
                  onTogglePlayPause={player.togglePlayPause}
                  onDownloadTracks={handleDownloadTracks}
                  onDeleteDownload={handleDeleteDownload}
                  onToggleFavoriteTrack={handleToggleFavoriteTrack}
                  onOpenContextMenu={handleOpenContextMenu}
                  onRemoveFromPlaylist={handleRemoveFromPlaylist}
                  onDeletePlaylist={handleDeletePlaylist}
                  onCancelDownloads={cancelAllDownloads}
                />
              )}

              {activeView.kind === "library" && (
                <LibraryView
                  initialTab={activeView.tab}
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
                  onDownloadTracks={handleDownloadTracks}
                  onDeleteDownload={handleDeleteDownload}
                  onToggleFavoriteTrack={handleToggleFavoriteTrack}
                  onOpenContextMenu={handleOpenContextMenu}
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
            </motion.div>
          </div>
        </main>

        {!isMobile && !isTablet && rightPanelOpen && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize now playing panel"
            onMouseDown={startResize("right")}
            className="w-2.5 shrink-0 cursor-col-resize flex items-center justify-center group"
          >
            <div className="w-[2px] h-12 rounded-full bg-transparent group-hover:bg-[var(--accent-emerald)]/60 transition-colors" />
          </div>
        )}

        {!isMobile && isTablet && rightPanelOpen && (
          <div
            onClick={() => setRightPanelOpen(false)}
            className="fixed top-14 inset-x-0 bottom-0 bg-black/45 z-30"
          />
        )}

        {!isMobile && (
          <div
            className={
              isTablet && rightPanelOpen
                ? "fixed top-14 right-2.5 bottom-[88px] z-40 shadow-2xl flex"
                : "flex"
            }
          >
            <NowPlayingPanel
              open={rightPanelOpen}
              width={panelWidths.right}
              currentTrack={player.state.currentTrack}
              reciter={playingReciter}
              queue={player.state.queue}
              queueIndex={player.state.queueIndex}
              isLiked={
                player.state.currentTrack
                  ? favoriteTrackKeys.has(player.state.currentTrack.trackKey)
                  : false
              }
              isDownloaded={
                player.state.currentTrack
                  ? downloadedTrackKeys.has(player.state.currentTrack.trackKey)
                  : false
              }
              isFavoriteReciter={
                player.state.currentTrack
                  ? favoriteReciterSet.has(player.state.currentTrack.reciterId)
                  : false
              }
              onClose={() => setRightPanelOpen(false)}
              onToggleLike={handleToggleFavoriteTrack}
              onDownloadTrack={(t) => handleDownloadTracks([t])}
              onToggleFavoriteReciter={handleToggleFavoriteReciter}
              onOpenReciter={(reciterId, moshafId) =>
                navigate({ kind: "reciter", reciterId, moshafId })
              }
              onPlayAt={(idx) => player.playQueue(player.state.queue, idx)}
              onMoveQueueItem={player.moveQueueItem}
              onRemoveQueueItem={player.removeQueueItem}
              onClearQueue={() => {
                player.clearQueue();
                pushToast("Cleared upcoming queue");
              }}
            />
          </div>
        )}

        {isMobile && (
          <div className="pointer-events-none absolute inset-x-3 bottom-1 z-30">
            <div className="pointer-events-auto">
              <MobileMiniPlayer
                player={player.state}
                isCurrentLiked={
                  player.state.currentTrack
                    ? favoriteTrackKeys.has(player.state.currentTrack.trackKey)
                    : false
                }
                onExpand={() => setMobilePlayerOpen(true)}
                onTogglePlay={player.togglePlayPause}
                onToggleLike={handleToggleFavoriteTrack}
              />
            </div>
          </div>
        )}
      </div>

      {isMobile ? (
        <>
          <MobileBottomNav
            activeView={activeView}
            activeDownloadsCount={activeDownloadsCount}
            onNavigate={navigate}
          />
          <MobileNowPlayingSheet
            open={mobilePlayerOpen}
            player={player.state}
            reciter={playingReciter}
            isLiked={
              player.state.currentTrack
                ? favoriteTrackKeys.has(player.state.currentTrack.trackKey)
                : false
            }
            isDownloaded={
              player.state.currentTrack
                ? downloadedTrackKeys.has(player.state.currentTrack.trackKey)
                : false
            }
            onClose={() => setMobilePlayerOpen(false)}
            onTogglePlay={player.togglePlayPause}
            onNext={player.playNext}
            onPrev={player.playPrev}
            onSeek={player.seekTo}
            onToggleShuffle={player.toggleShuffle}
            onCycleRepeat={player.cycleRepeat}
            onSetSleepTimer={player.setSleepTimer}
            onToggleLike={handleToggleFavoriteTrack}
            onDownloadTrack={(t) => handleDownloadTracks([t])}
            onOpenReciter={(reciterId, moshafId) =>
              navigate({ kind: "reciter", reciterId, moshafId })
            }
            onOpenContextMenu={handleOpenContextMenu}
            onPlayAt={(idx) => player.playQueue(player.state.queue, idx)}
            onMoveQueueItem={player.moveQueueItem}
            onRemoveQueueItem={player.removeQueueItem}
            onClearQueue={() => {
              player.clearQueue();
              pushToast("Cleared upcoming queue");
            }}
          />
        </>
      ) : (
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
          rightPanelOpen={rightPanelOpen}
          onTogglePlay={player.togglePlayPause}
          onNext={player.playNext}
          onPrev={player.playPrev}
          onSeek={player.seekTo}
          onVolumeChange={player.changeVolume}
          onToggleMute={player.toggleMute}
          onToggleShuffle={player.toggleShuffle}
          onCycleRepeat={player.cycleRepeat}
          onToggleLike={handleToggleFavoriteTrack}
          onOpenReciter={(reciterId, moshafId) =>
            navigate({ kind: "reciter", reciterId, moshafId })
          }
          onToggleRightPanel={() => setRightPanelOpen((o) => !o)}
          onOpenContextMenu={handleOpenContextMenu}
        />
      )}

      <CreatePlaylistDialog
        open={createPlaylistOpen}
        onClose={() => setCreatePlaylistOpen(false)}
        onCreate={handleCreatePlaylist}
      />

      <SettingsDialog
        open={settingsOpen}
        theme={theme}
        systemSettings={systemSettings}
        offlineMode={offlineMode}
        downloadsCount={dbState.downloads.length}
        downloadsTotalBytes={downloadsTotalBytes}
        updateStatus={updateStatus}
        checkingUpdate={checkingUpdate}
        installingUpdate={installingUpdate}
        hasAvailableUpdate={Boolean(availableUpdate)}
        updateDownloadPct={updateDownloadPct}
        sleepTimerMode={player.state.sleepTimerMode}
        sleepRemainingSecs={player.state.sleepRemainingSecs}
        onSetSleepTimer={player.setSleepTimer}
        onThemeChange={setTheme}
        onSystemSettingsChange={setSystemSettings}
        onToggleOfflineMode={handleToggleOfflineMode}
        onCheckForUpdates={() => handleCheckForUpdates(false)}
        onInstallUpdate={handleInstallAvailableUpdate}
        onOpenDownloads={() => navigate({ kind: "downloads" })}
        onClearAllDownloads={async () => {
          const keys = dbState.downloads.map((d) => d.trackKey);
          for (const k of keys) {
            await handleDeleteDownload(k);
          }
          pushToast("Cleared offline downloads");
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <UpdateDialog
        open={updateDialogOpen && Boolean(availableUpdate)}
        version={availableUpdate?.version ?? ""}
        notes={availableUpdate?.notes}
        installing={installingUpdate}
        downloadPct={updateDownloadPct}
        isAndroid={isAndroidTauri()}
        onDownload={handleInstallAvailableUpdate}
        onDismiss={() => setUpdateDialogOpen(false)}
      />

      <ContextMenu
        menu={contextMenu}
        playlists={dbState.playlists}
        favoriteTrackKeys={favoriteTrackKeys}
        downloadedTrackKeys={downloadedTrackKeys}
        pinnedKeys={pinnedKeys}
        onClose={() => setContextMenu(null)}
        onPlayTrack={(t) => player.playQueue([t], 0)}
        onPlayNext={(t) => {
          player.insertPlayNext(t);
          pushToast("Added to play next");
        }}
        onAddToQueue={(t) => {
          player.enqueueTrack(t);
          pushToast("Added to queue");
        }}
        onToggleLikeTrack={handleToggleFavoriteTrack}
        onDownloadTrack={(t) => handleDownloadTracks([t])}
        onDeleteDownload={handleDeleteDownload}
        onAddTrackToPlaylist={handleAddToPlaylist}
        onOpenReciter={(reciterId, moshafId) =>
          navigate({ kind: "reciter", reciterId, moshafId })
        }
        onPlayPlaylist={(tracks) => {
          if (tracks.length > 0) player.playQueue(tracks, 0);
        }}
        onMergeTracksToPlaylist={handleMergeTracksToPlaylist}
        onTogglePin={handleTogglePin}
        onDeletePlaylist={handleDeletePlaylist}
        onUnfollowReciter={handleToggleFavoriteReciter}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
