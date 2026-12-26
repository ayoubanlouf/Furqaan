import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { AppDbState, DownloadProgressEvent, TrackRef } from "../types";
import { buildSurahAudioUrl } from "./mp3quran";

const WEB_FALLBACK_KEY = "furqaan_web_db_v1";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function getWebState(): AppDbState {
  try {
    const raw = localStorage.getItem(WEB_FALLBACK_KEY);
    if (raw) return JSON.parse(raw) as AppDbState;
  } catch {
    // ignore
  }
  return {
    downloads: [],
    playlists: [],
    favoriteReciterIds: [],
    favoriteTracks: [],
    history: [],
  };
}

function saveWebState(state: AppDbState) {
  try {
    localStorage.setItem(WEB_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export async function dbGetState(): Promise<AppDbState> {
  if (!isTauriRuntime()) return getWebState();
  return invoke<AppDbState>("db_get_state");
}

export async function dbCreatePlaylist(id: string, name: string, description: string): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    s.playlists.unshift({ id, name, description, createdAt: String(Date.now()), tracks: [] });
    saveWebState(s);
    return;
  }
  await invoke("db_create_playlist", { id, name, description });
}

export async function dbDeletePlaylist(id: string): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    s.playlists = s.playlists.filter((p) => p.id !== id);
    saveWebState(s);
    return;
  }
  await invoke("db_delete_playlist", { id });
}

export async function dbAddTrackToPlaylist(playlistId: string, track: TrackRef): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const pl = s.playlists.find((p) => p.id === playlistId);
    if (pl && !pl.tracks.some((t) => t.trackKey === track.trackKey)) {
      pl.tracks.push(track);
      saveWebState(s);
    }
    return;
  }
  await invoke("db_add_track_to_playlist", { playlistId, track });
}

export async function dbRemoveTrackFromPlaylist(playlistId: string, trackKey: string): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const pl = s.playlists.find((p) => p.id === playlistId);
    if (pl) {
      pl.tracks = pl.tracks.filter((t) => t.trackKey !== trackKey);
      saveWebState(s);
    }
    return;
  }
  await invoke("db_remove_track_from_playlist", { playlistId, trackKey });
}

export async function dbToggleFavoriteReciter(reciterId: number): Promise<boolean> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const exists = s.favoriteReciterIds.includes(reciterId);
    s.favoriteReciterIds = exists
      ? s.favoriteReciterIds.filter((id) => id !== reciterId)
      : [reciterId, ...s.favoriteReciterIds];
    saveWebState(s);
    return !exists;
  }
  return invoke<boolean>("db_toggle_favorite_reciter", { reciterId });
}

export async function dbToggleFavoriteTrack(track: TrackRef): Promise<boolean> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const exists = s.favoriteTracks.some((t) => t.trackKey === track.trackKey);
    s.favoriteTracks = exists
      ? s.favoriteTracks.filter((t) => t.trackKey !== track.trackKey)
      : [track, ...s.favoriteTracks];
    saveWebState(s);
    return !exists;
  }
  return invoke<boolean>("db_toggle_favorite_track", { track });
}

export async function dbRecordHistory(track: TrackRef, positionSecs: number): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    s.history = [
      { ...track, positionSecs, playedAt: String(Date.now()) },
      ...s.history.filter((h) => h.trackKey !== track.trackKey),
    ].slice(0, 30);
    saveWebState(s);
    return;
  }
  await invoke("db_record_history", { track, positionSecs });
}

export async function dbDeleteDownload(trackKey: string): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("db_delete_download", { trackKey });
}

export async function dbDeleteMoshafDownloads(reciterId: number, moshafId: number): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("db_delete_moshaf_downloads", { reciterId, moshafId });
}

export async function downloadTracks(tracks: TrackRef[]): Promise<void> {
  if (!isTauriRuntime()) {
    // In pure browser preview, trigger standard file download for single track
    if (tracks.length === 1) {
      const t = tracks[0];
      const a = document.createElement("a");
      a.href = buildSurahAudioUrl(t.serverUrl, t.surahNumber);
      a.download = `${String(t.surahNumber).padStart(3, "0")}.mp3`;
      a.target = "_blank";
      a.click();
    }
    return;
  }
  await invoke("download_tracks", {
    tracks: tracks.map((t) => ({
      trackKey: t.trackKey,
      reciterId: t.reciterId,
      moshafId: t.moshafId,
      surahNumber: t.surahNumber,
      url: buildSurahAudioUrl(t.serverUrl, t.surahNumber),
    })),
  });
}

export async function cancelAllDownloads(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("cancel_all_downloads");
}

export async function listenDownloadProgress(
  handler: (evt: DownloadProgressEvent) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) {
    return () => {};
  }
  return listen<DownloadProgressEvent>("download-progress", (e) => handler(e.payload));
}

export function resolvePlayableUrl(track: TrackRef, localFilePath?: string): string {
  if (localFilePath && isTauriRuntime()) {
    return convertFileSrc(localFilePath);
  }
  return buildSurahAudioUrl(track.serverUrl, track.surahNumber);
}

export async function syncAutostartSetting(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const { enable, disable, isEnabled } = await import(
      "@tauri-apps/plugin-autostart"
    );
    const currently = await isEnabled();
    if (enabled && !currently) await enable();
    else if (!enabled && currently) await disable();
  } catch {
    // ignore in non-desktop environments
  }
}

export async function setMinimizeToTray(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("set_minimize_to_tray", { enabled });
  } catch {
    // ignore
  }
}

export async function setDiscordRpcEnabled(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("set_discord_rpc_enabled", { enabled });
  } catch {
    // ignore
  }
}

export async function updateDiscordPresence(params: {
  surahTitle: string;
  reciterLine: string;
  largeImage: string;
  elapsedSecs: number;
  durationSecs: number;
  isPlaying: boolean;
}): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("update_discord_presence", params);
  } catch {
    // ignore
  }
}

export async function checkForAppUpdate(): Promise<{
  available: boolean;
  version?: string;
  install?: () => Promise<void>;
}> {
  if (!isTauriRuntime()) {
    return { available: false };
  }
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = await check();
  if (!update) {
    return { available: false };
  }
  return {
    available: true,
    version: update.version,
    install: async () => {
      await update.downloadAndInstall();
      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    },
  };
}
