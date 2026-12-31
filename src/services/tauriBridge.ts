import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { AppDbState, DownloadProgressEvent, TrackRef } from "../types";
import { buildSurahAudioUrl } from "./mp3quran";

const WEB_FALLBACK_KEY = "furqaan_web_db_v1";
export const APP_VERSION = "1.0.5";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function isAndroidUserAgent(): boolean {
  return (
    typeof navigator !== "undefined" &&
    /Android/i.test(navigator.userAgent || "")
  );
}

export function isAndroidTauri(): boolean {
  return isTauriRuntime() && isAndroidUserAgent();
}

export function isDesktopTauri(): boolean {
  return isTauriRuntime() && !isAndroidUserAgent();
}

export type ClientPlatform =
  | "desktop-tauri"
  | "android-tauri"
  | "web-android"
  | "web-ios"
  | "web-desktop";

export function getClientPlatform(): ClientPlatform {
  if (isAndroidTauri()) return "android-tauri";
  if (isTauriRuntime()) return "desktop-tauri";
  if (isAndroidUserAgent()) return "web-android";
  if (
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod/i.test(navigator.userAgent || "")
  ) {
    return "web-ios";
  }
  return "web-desktop";
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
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

const WEB_AUDIO_CACHE = "furqaan-offline-audio-v1";
const webDownloadListeners = new Set<(evt: DownloadProgressEvent) => void>();
let webDownloadAbort: AbortController | null = null;

function emitWebProgress(evt: DownloadProgressEvent) {
  for (const fn of webDownloadListeners) {
    fn(evt);
  }
}

export async function dbDeleteDownload(trackKey: string): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const target = s.downloads.find((d) => d.trackKey === trackKey);
    s.downloads = s.downloads.filter((d) => d.trackKey !== trackKey);
    saveWebState(s);
    if (target && typeof caches !== "undefined") {
      try {
        const cache = await caches.open(WEB_AUDIO_CACHE);
        await cache.delete(target.filePath);
      } catch {
        // ignore cache errors
      }
    }
    return;
  }
  await invoke("db_delete_download", { trackKey });
}

export async function dbDeleteMoshafDownloads(reciterId: number, moshafId: number): Promise<void> {
  if (!isTauriRuntime()) {
    const s = getWebState();
    const removed = s.downloads.filter(
      (d) => d.reciterId === reciterId && d.moshafId === moshafId
    );
    s.downloads = s.downloads.filter(
      (d) => !(d.reciterId === reciterId && d.moshafId === moshafId)
    );
    saveWebState(s);
    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(WEB_AUDIO_CACHE);
        await Promise.all(removed.map((d) => cache.delete(d.filePath)));
      } catch {
        // ignore
      }
    }
    return;
  }
  await invoke("db_delete_moshaf_downloads", { reciterId, moshafId });
}

export async function downloadTracks(tracks: TrackRef[]): Promise<void> {
  if (!isTauriRuntime()) {
    if (typeof caches === "undefined") return;
    webDownloadAbort = new AbortController();
    const signal = webDownloadAbort.signal;
    const cache = await caches.open(WEB_AUDIO_CACHE);

    for (const t of tracks) {
      emitWebProgress({
        trackKey: t.trackKey,
        downloadedBytes: 0,
        totalBytes: null,
        status: "queued",
        filePath: null,
        error: null,
      });
    }

    for (const t of tracks) {
      const url = buildSurahAudioUrl(t.serverUrl, t.surahNumber);
      if (signal.aborted) {
        emitWebProgress({
          trackKey: t.trackKey,
          downloadedBytes: 0,
          totalBytes: null,
          status: "cancelled",
          filePath: null,
          error: null,
        });
        continue;
      }
      try {
        const res = await fetch(url, { signal, mode: "cors" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const totalHeader = res.headers.get("content-length");
        const totalBytes = totalHeader ? Number(totalHeader) : null;
        const reader = res.body?.getReader();
        const chunks: Uint8Array[] = [];
        let downloaded = 0;

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              downloaded += value.byteLength;
              emitWebProgress({
                trackKey: t.trackKey,
                downloadedBytes: downloaded,
                totalBytes,
                status: "downloading",
                filePath: null,
                error: null,
              });
            }
          }
        }

        const blob = new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
        const sizeBytes = blob.size || downloaded;
        await cache.put(
          url,
          new Response(blob, {
            status: 200,
            headers: { "Content-Type": "audio/mpeg", "Content-Length": String(sizeBytes) },
          })
        );

        const s = getWebState();
        s.downloads = [
          {
            trackKey: t.trackKey,
            reciterId: t.reciterId,
            moshafId: t.moshafId,
            surahNumber: t.surahNumber,
            filePath: url,
            sizeBytes,
            downloadedAt: String(Date.now()),
          },
          ...s.downloads.filter((d) => d.trackKey !== t.trackKey),
        ];
        saveWebState(s);

        emitWebProgress({
          trackKey: t.trackKey,
          downloadedBytes: sizeBytes,
          totalBytes: sizeBytes,
          status: "completed",
          filePath: url,
          error: null,
        });
      } catch (err) {
        emitWebProgress({
          trackKey: t.trackKey,
          downloadedBytes: 0,
          totalBytes: null,
          status: signal.aborted ? "cancelled" : "error",
          filePath: null,
          error: err instanceof Error ? err.message : "Download failed",
        });
      }
    }
    webDownloadAbort = null;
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
  if (!isTauriRuntime()) {
    webDownloadAbort?.abort();
    return;
  }
  await invoke("cancel_all_downloads");
}

export async function listenDownloadProgress(
  handler: (evt: DownloadProgressEvent) => void
): Promise<UnlistenFn> {
  if (!isTauriRuntime()) {
    webDownloadListeners.add(handler);
    return () => {
      webDownloadListeners.delete(handler);
    };
  }
  return listen<DownloadProgressEvent>("download-progress", (e) => handler(e.payload));
}

export function resolvePlayableUrl(track: TrackRef, localFilePath?: string): string {
  if (localFilePath && isTauriRuntime()) {
    return convertFileSrc(localFilePath);
  }
  return buildSurahAudioUrl(track.serverUrl, track.surahNumber);
}

export async function resolvePlayableUrlAsync(
  track: TrackRef,
  localFilePath?: string
): Promise<{ url: string; isObjectUrl: boolean }> {
  if (localFilePath && isTauriRuntime()) {
    return { url: convertFileSrc(localFilePath), isObjectUrl: false };
  }
  const remoteUrl = buildSurahAudioUrl(track.serverUrl, track.surahNumber);
  if (localFilePath && !isTauriRuntime() && typeof caches !== "undefined") {
    try {
      const cache = await caches.open(WEB_AUDIO_CACHE);
      const match = await cache.match(localFilePath);
      if (match) {
        const blob = await match.blob();
        return { url: URL.createObjectURL(blob), isObjectUrl: true };
      }
    } catch {
      // fall back to remote URL
    }
  }
  return { url: remoteUrl, isObjectUrl: false };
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
  notes?: string;
  install?: (onProgress?: (pct: number) => void) => Promise<void>;
}> {
  if (!isTauriRuntime()) {
    return { available: false };
  }
  if (isAndroidTauri()) {
    let remoteVer = "";
    let notes = "";
    try {
      const raw = await invoke<string>("check_android_update");
      const data = JSON.parse(raw) as { version?: string; notes?: string };
      remoteVer = (data.version ?? "").replace(/^v/i, "");
      notes = data.notes ?? "";
    } catch {
      const res = await fetch(
        "https://api.github.com/repos/ayoubanlouf/Furqaan/releases/latest",
        { cache: "no-store" }
      );
      if (!res.ok) {
        throw new Error(`Update check failed (${res.status})`);
      }
      const data = (await res.json()) as { tag_name?: string; body?: string };
      remoteVer = (data.tag_name ?? "").replace(/^v/i, "");
      notes = data.body ?? "";
    }
    if (!remoteVer || compareSemver(remoteVer, APP_VERSION) <= 0) {
      return { available: false };
    }
    const apkUrl = `https://github.com/ayoubanlouf/Furqaan/releases/download/v${remoteVer}/Furqaan_${remoteVer}_android_arm64.apk`;
    return {
      available: true,
      version: remoteVer,
      notes,
      install: async () => {
        const { openUrl } = await import("@tauri-apps/plugin-opener");
        await openUrl(apkUrl);
      },
    };
  }
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = await check();
  if (!update) {
    return { available: false };
  }
  return {
    available: true,
    version: update.version,
    notes: update.body ?? undefined,
    install: async (onProgress?: (pct: number) => void) => {
      let downloaded = 0;
      let total = 0;
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength ?? 0;
          onProgress?.(0);
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          if (total > 0) {
            onProgress?.(Math.min(100, Math.round((downloaded / total) * 100)));
          }
        } else if (event.event === "Finished") {
          onProgress?.(100);
        }
      });
      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    },
  };
}
