export interface Moshaf {
  id: number;
  name: string;
  server: string;
  surahTotal: number;
  surahList: number[];
}

export interface Reciter {
  id: number;
  name: string;
  nameAr: string;
  letter: string;
  moshaf: Moshaf[];
  maxSurahs: number;
}

export interface SurahMeta {
  number: number;
  nameEn: string;
  transliteration: string;
  nameAr: string;
  ayahCount: number;
  revelationType: "Makki" | "Madani";
}

export interface TrackRef {
  trackKey: string;
  reciterId: number;
  reciterName: string;
  moshafId: number;
  moshafName: string;
  surahNumber: number;
  serverUrl: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  tracks: TrackRef[];
}

export interface DownloadedTrack {
  trackKey: string;
  reciterId: number;
  moshafId: number;
  surahNumber: number;
  filePath: string;
  sizeBytes: number;
  downloadedAt: string;
}

export interface HistoryItem extends TrackRef {
  positionSecs: number;
  playedAt: string;
}

export interface AppDbState {
  downloads: DownloadedTrack[];
  playlists: Playlist[];
  favoriteReciterIds: number[];
  favoriteTracks: TrackRef[];
  history: HistoryItem[];
}

export interface DownloadProgressEvent {
  trackKey: string;
  downloadedBytes: number;
  totalBytes: number | null;
  status: "queued" | "downloading" | "completed" | "error" | "cancelled";
  filePath: string | null;
  error: string | null;
}

export type RepeatMode = "off" | "all" | "one";
export type SurfaceTheme = "obscure" | "dark" | "light";
export type AccentTheme =
  | "emerald"
  | "gold"
  | "crimson"
  | "sapphire"
  | "violet"
  | "rose";

export type ViewPage =
  | { kind: "home" }
  | { kind: "search" }
  | { kind: "library"; tab?: "playlists" | "reciters" | "liked" }
  | { kind: "downloads" }
  | { kind: "reciter"; reciterId: number; moshafId?: number }
  | { kind: "playlist"; playlistId: string };
