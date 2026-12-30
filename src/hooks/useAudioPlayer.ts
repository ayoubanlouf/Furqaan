import { useCallback, useEffect, useRef, useState } from "react";
import { DownloadedTrack, RepeatMode, TrackRef } from "../types";
import {
  dbRecordHistory,
  resolvePlayableUrlAsync,
} from "../services/tauriBridge";
import { SURAHS } from "../data/surahs";
import { getReciterPhotoUrl } from "../data/reciterPhotos";

const AUDIO_PREFS_KEY = "furqaan_audio_prefs_v1";
const SESSION_KEY = "furqaan_session_v1";

interface SavedSession {
  queue: TrackRef[];
  queueIndex: number;
  currentTime: number;
  shuffle: boolean;
  repeat: RepeatMode;
}

function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (
      !Array.isArray(parsed.queue) ||
      parsed.queue.length === 0 ||
      typeof parsed.queueIndex !== "number" ||
      parsed.queueIndex < 0 ||
      parsed.queueIndex >= parsed.queue.length
    ) {
      return null;
    }
    return {
      queue: parsed.queue,
      queueIndex: parsed.queueIndex,
      currentTime:
        typeof parsed.currentTime === "number" && parsed.currentTime >= 0
          ? parsed.currentTime
          : 0,
      shuffle: Boolean(parsed.shuffle),
      repeat:
        parsed.repeat === "all" || parsed.repeat === "one" ? parsed.repeat : "off",
    };
  } catch {
    return null;
  }
}

function loadAudioPrefs(): { volume: number; isMuted: boolean; playbackRate: number } {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as {
        volume?: number;
        isMuted?: boolean;
        playbackRate?: number;
      };
      return {
        volume:
          typeof p.volume === "number"
            ? Math.max(0, Math.min(1, p.volume))
            : 0.85,
        isMuted: Boolean(p.isMuted),
        playbackRate:
          typeof p.playbackRate === "number" && p.playbackRate > 0
            ? p.playbackRate
            : 1,
      };
    }
  } catch {
    // ignore
  }
  return { volume: 0.85, isMuted: false, playbackRate: 1 };
}

export type SleepTimerMode = "off" | "end_of_surah" | 15 | 30 | 45 | 60;

export interface AudioPlayerState {
  currentTrack: TrackRef | null;
  queue: TrackRef[];
  queueIndex: number;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  shuffle: boolean;
  repeat: RepeatMode;
  sleepTimerMode: SleepTimerMode;
  sleepRemainingSecs: number | null;
  error: string | null;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function useAudioPlayer(
  downloadsMap: Map<string, DownloadedTrack>,
  onHistoryUpdated?: () => void,
  onStreamError?: () => void,
  offlineMode = false
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const loadSeqRef = useRef<number>(0);
  const initialSession = useRef<SavedSession | null>(loadSavedSession());
  const pendingSeekRef = useRef<number | null>(
    initialSession.current ? initialSession.current.currentTime : null
  );
  const restoredAudioRef = useRef<boolean>(false);
  const [queue, setQueue] = useState<TrackRef[]>(
    () => initialSession.current?.queue ?? []
  );
  const [queueIndex, setQueueIndex] = useState<number>(
    () => initialSession.current?.queueIndex ?? -1
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState<number>(
    () => initialSession.current?.currentTime ?? 0
  );
  const [duration, setDuration] = useState(0);
  const initialPrefs = useRef(loadAudioPrefs());
  const [volume, setVolume] = useState(initialPrefs.current.volume);
  const [isMuted, setIsMuted] = useState(initialPrefs.current.isMuted);
  const [playbackRate, setPlaybackRate] = useState(
    initialPrefs.current.playbackRate
  );
  const [shuffle, setShuffle] = useState<boolean>(
    () => initialSession.current?.shuffle ?? false
  );
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>("off");
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);
  const [sleepRemainingSecs, setSleepRemainingSecs] = useState<number | null>(null);
  const sleepTimerModeRef = useRef<SleepTimerMode>("off");
  sleepTimerModeRef.current = sleepTimerMode;
  const [repeat, setRepeat] = useState<RepeatMode>(
    () => initialSession.current?.repeat ?? "off"
  );
  const [error, setError] = useState<string | null>(null);

  const currentTrack = queueIndex >= 0 && queueIndex < queue.length ? queue[queueIndex] : null;
  const lastSavedRef = useRef<number>(0);
  const lastSessionSavedRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({ volume, isMuted, playbackRate })
      );
    } catch {
      // ignore
    }
  }, [isMuted, playbackRate, volume]);

  // Initialize single Audio instance
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.src = "";
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
  }, []);

  // Pre-load restored session track (paused at saved timestamp) on initial mount
  useEffect(() => {
    const audio = audioRef.current;
    const saved = initialSession.current;
    if (!audio || !saved || restoredAudioRef.current) return;
    const track = saved.queue[saved.queueIndex];
    if (!track) return;
    restoredAudioRef.current = true;
    const local = downloadsMap.get(track.trackKey);
    resolvePlayableUrlAsync(track, local?.filePath).then(({ url, isObjectUrl }) => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
      }
      activeObjectUrlRef.current = isObjectUrl ? url : null;
      audio.src = url;
      audio.playbackRate = playbackRate;
      audio.volume = isMuted ? 0 : volume;
    });
  }, [downloadsMap, isMuted, playbackRate, volume]);

  const persistSession = useCallback(
    (timeOverride?: number) => {
      try {
        if (queue.length === 0 || queueIndex < 0) {
          localStorage.removeItem(SESSION_KEY);
          return;
        }
        const t =
          typeof timeOverride === "number"
            ? timeOverride
            : audioRef.current?.currentTime ?? currentTime;
        const payload: SavedSession = {
          queue,
          queueIndex,
          currentTime: Number.isFinite(t) && t >= 0 ? t : 0,
          shuffle,
          repeat,
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
      } catch {
        // ignore quota errors
      }
    },
    [currentTime, queue, queueIndex, repeat, shuffle]
  );

  useEffect(() => {
    persistSession();
  }, [persistSession]);

  useEffect(() => {
    const onBeforeUnload = () => persistSession();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [persistSession]);

  const loadAndPlay = useCallback(
    (track: TrackRef, startAtSecs = 0) => {
      const audio = audioRef.current;
      if (!audio) return;
      const local = downloadsMap.get(track.trackKey);
      if (offlineMode && !local) {
        audio.pause();
        setIsPlaying(false);
        setIsBuffering(false);
        setError("Offline Mode is on — download this surah to play offline.");
        return;
      }
      const seq = ++loadSeqRef.current;
      pendingSeekRef.current = startAtSecs > 0 ? startAtSecs : null;
      setCurrentTime(startAtSecs > 0 ? startAtSecs : 0);
      setDuration(0);
      setError(null);
      setIsBuffering(true);
      resolvePlayableUrlAsync(track, local?.filePath).then(({ url, isObjectUrl }) => {
        if (seq !== loadSeqRef.current) {
          if (isObjectUrl) URL.revokeObjectURL(url);
          return;
        }
        if (activeObjectUrlRef.current) {
          URL.revokeObjectURL(activeObjectUrlRef.current);
        }
        activeObjectUrlRef.current = isObjectUrl ? url : null;
        audio.src = url;
        audio.playbackRate = playbackRate;
        audio.volume = isMuted ? 0 : volume;
        if (startAtSecs > 0) {
          audio.currentTime = startAtSecs;
        }
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setIsBuffering(false);
            dbRecordHistory(track, startAtSecs).then(() => onHistoryUpdated?.());
          })
          .catch(() => {
            setIsPlaying(false);
            setIsBuffering(false);
            setError("Audio stream unavailable. Check your connection or play a downloaded surah.");
            onStreamError?.();
          });
      });
    },
    [downloadsMap, isMuted, offlineMode, onHistoryUpdated, onStreamError, playbackRate, volume]
  );

  const playQueue = useCallback(
    (tracks: TrackRef[], startIndex = 0, startAtSecs = 0) => {
      if (tracks.length === 0) return;
      const safeIdx = Math.max(0, Math.min(startIndex, tracks.length - 1));
      setQueue(tracks);
      setQueueIndex(safeIdx);
      loadAndPlay(tracks[safeIdx], startAtSecs);
    },
    [loadAndPlay]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err: unknown) =>
          setError(err instanceof Error ? err.message : "Playback failed")
        );
    } else {
      audio.pause();
      setIsPlaying(false);
      dbRecordHistory(currentTrack, audio.currentTime).then(() => onHistoryUpdated?.());
    }
  }, [currentTrack, onHistoryUpdated]);

  const playNext = useCallback(() => {
    if (queue.length === 0) return;
    if (repeat === "one" && currentTrack) {
      loadAndPlay(currentTrack, 0);
      return;
    }
    let nextIdx: number;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === queueIndex);
    } else {
      nextIdx = queueIndex + 1;
      if (nextIdx >= queue.length) {
        if (repeat === "all") {
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
    }
    setQueueIndex(nextIdx);
    loadAndPlay(queue[nextIdx], 0);
  }, [currentTrack, loadAndPlay, queue, queueIndex, repeat, shuffle]);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (queue.length === 0) return;
    const prevIdx = queueIndex - 1 < 0 ? (repeat === "all" ? queue.length - 1 : 0) : queueIndex - 1;
    setQueueIndex(prevIdx);
    loadAndPlay(queue[prevIdx], 0);
  }, [loadAndPlay, queue, queueIndex, repeat]);

  const seekTo = useCallback((secs: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = secs;
    setCurrentTime(secs);
  }, []);

  const changeVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      return next;
    });
  }, [volume]);

  const changePlaybackRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === "off" ? "all" : prev === "all" ? "one" : "off"));
  }, []);

  const insertPlayNext = useCallback(
    (track: TrackRef) => {
      if (queue.length === 0 || queueIndex < 0) {
        playQueue([track], 0);
        return;
      }
      setQueue((prev) => {
        const next = [...prev];
        next.splice(queueIndex + 1, 0, track);
        return next;
      });
    },
    [playQueue, queue.length, queueIndex]
  );

  const enqueueTrack = useCallback(
    (track: TrackRef) => {
      if (queue.length === 0 || queueIndex < 0) {
        playQueue([track], 0);
        return;
      }
      setQueue((prev) => [...prev, track]);
    },
    [playQueue, queue.length, queueIndex]
  );

  const moveQueueItem = useCallback((fromIdx: number, toIdx: number) => {
    setQueue((prev) => {
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.length ||
        toIdx >= prev.length ||
        fromIdx === toIdx
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setQueueIndex((cur) => {
      if (cur === fromIdx) return toIdx;
      if (fromIdx < cur && toIdx >= cur) return cur - 1;
      if (fromIdx > cur && toIdx <= cur) return cur + 1;
      return cur;
    });
  }, []);

  const removeQueueItem = useCallback((idx: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== idx));
    setQueueIndex((cur) => {
      if (idx < cur) return cur - 1;
      if (idx === cur) return Math.max(0, cur - 1);
      return cur;
    });
  }, []);

  const clearQueue = useCallback(() => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setQueueIndex(0);
    } else {
      setQueue([]);
      setQueueIndex(-1);
    }
  }, [currentTrack]);

  // Wire audio DOM events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      const now = Date.now();
      if (now - lastSessionSavedRef.current > 3000) {
        lastSessionSavedRef.current = now;
        persistSession(audio.currentTime);
      }
      if (currentTrack && now - lastSavedRef.current > 10000) {
        lastSavedRef.current = now;
        dbRecordHistory(currentTrack, audio.currentTime);
      }
    };
    const onLoadedMetadata = () => {
      setDuration(audio.duration || 0);
      if (pendingSeekRef.current !== null && pendingSeekRef.current > 0) {
        const clamped = Math.min(
          audio.duration || pendingSeekRef.current,
          pendingSeekRef.current
        );
        audio.currentTime = clamped;
        setCurrentTime(clamped);
        pendingSeekRef.current = null;
      }
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const onEnded = () => {
      if (sleepTimerModeRef.current === "end_of_surah") {
        setIsPlaying(false);
        setSleepTimerMode("off");
        setSleepEndAt(null);
        setSleepRemainingSecs(null);
        return;
      }
      playNext();
    };
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setError("Audio stream unavailable. Check your connection or play a downloaded surah.");
      onStreamError?.();
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [currentTrack, onStreamError, persistSession, playNext]);

  // Windows hardware media keys & SMTC overlay (navigator.mediaSession)
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    if (!currentTrack) {
      ms.metadata = null;
      ms.playbackState = "none";
      return;
    }
    const surah = SURAHS.find((s) => s.number === currentTrack.surahNumber);
    const title = surah
      ? `${surah.number}. ${surah.transliteration}`
      : `Surah ${currentTrack.surahNumber}`;
    const photoUrl = getReciterPhotoUrl(currentTrack.reciterId);

    if (typeof MediaMetadata !== "undefined") {
      ms.metadata = new MediaMetadata({
        title,
        artist: currentTrack.reciterName,
        album: currentTrack.moshafName || "Furqaan",
        artwork: photoUrl
          ? [{ src: photoUrl, sizes: "512x512", type: "image/jpeg" }]
          : [],
      });
    }

    const safeSetHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action in this WebView
      }
    };

    safeSetHandler("play", () => {
      const audio = audioRef.current;
      if (audio && audio.paused) togglePlayPause();
    });
    safeSetHandler("pause", () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) togglePlayPause();
    });
    safeSetHandler("previoustrack", () => playPrev());
    safeSetHandler("nexttrack", () => playNext());
    safeSetHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") seekTo(details.seekTime);
    });
    safeSetHandler("seekbackward", (details) => {
      const audio = audioRef.current;
      if (audio) seekTo(Math.max(0, audio.currentTime - (details.seekOffset || 10)));
    });
    safeSetHandler("seekforward", (details) => {
      const audio = audioRef.current;
      if (audio) {
        seekTo(
          Math.min(audio.duration || 0, audio.currentTime + (details.seekOffset || 10))
        );
      }
    });

    return () => {
      safeSetHandler("play", null);
      safeSetHandler("pause", null);
      safeSetHandler("previoustrack", null);
      safeSetHandler("nexttrack", null);
      safeSetHandler("seekto", null);
      safeSetHandler("seekbackward", null);
      safeSetHandler("seekforward", null);
    };
  }, [currentTrack, playNext, playPrev, seekTo, togglePlayPause]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    ms.playbackState = currentTrack ? (isPlaying ? "playing" : "paused") : "none";
    if (
      currentTrack &&
      typeof ms.setPositionState === "function" &&
      Number.isFinite(duration) &&
      duration > 0
    ) {
      try {
        ms.setPositionState({
          duration,
          playbackRate,
          position: Math.min(duration, Math.max(0, currentTime)),
        });
      } catch {
        // ignore invalid position state
      }
    }
  }, [currentTime, currentTrack, duration, isPlaying, playbackRate]);

  const lastAndroidPosSyncRef = useRef<{ time: number; dur: number }>({
    time: -1,
    dur: -1,
  });
  const androidArtworkSentRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const bridge = (
      window as unknown as {
        FurqaanAndroid?: {
          updateMediaState?: (
            title: string,
            artist: string,
            isPlaying: boolean,
            artworkUrl: string,
            durationMs: number,
            positionMs: number,
            speed: number
          ) => void;
          setMediaArtwork?: (artworkKey: string, dataUrl: string) => void;
          updateMediaPosition?: (
            positionMs: number,
            durationMs: number,
            isPlaying: boolean,
            speed: number
          ) => void;
          stopMediaService?: () => void;
        };
      }
    ).FurqaanAndroid;
    if (!bridge) return;
    if (!currentTrack) {
      lastAndroidPosSyncRef.current = { time: -1, dur: -1 };
      bridge.stopMediaService?.();
      return;
    }
    const surah = SURAHS[currentTrack.surahNumber - 1];
    const title = surah
      ? `${surah.number}. ${surah.transliteration}`
      : `Surah ${currentTrack.surahNumber}`;
    const artworkUrl = getReciterPhotoUrl(currentTrack.reciterId) || "";
    const durationMs =
      Number.isFinite(duration) && duration > 0 ? Math.round(duration * 1000) : 0;
    const audioPos = audioRef.current?.currentTime ?? currentTime;
    const positionMs =
      Number.isFinite(audioPos) && audioPos > 0 ? Math.round(audioPos * 1000) : 0;

    bridge.updateMediaState?.(
      title,
      currentTrack.reciterName,
      isPlaying,
      artworkUrl,
      durationMs,
      positionMs,
      playbackRate
    );
    lastAndroidPosSyncRef.current = { time: audioPos, dur: durationMs };

    if (
      artworkUrl &&
      !artworkUrl.startsWith("http") &&
      bridge.setMediaArtwork &&
      !androidArtworkSentRef.current.has(artworkUrl)
    ) {
      let cancelled = false;
      fetch(artworkUrl)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!blob || cancelled) return;
          const reader = new FileReader();
          reader.onloadend = () => {
            if (cancelled || typeof reader.result !== "string") return;
            androidArtworkSentRef.current.add(artworkUrl);
            bridge.setMediaArtwork?.(artworkUrl, reader.result);
          };
          reader.readAsDataURL(blob);
        })
        .catch(() => {
          // Ignore artwork fetch error
        });
      return () => {
        cancelled = true;
      };
    }
  }, [currentTrack, duration, isPlaying, playbackRate]);

  useEffect(() => {
    if (typeof window === "undefined" || !currentTrack) return;
    const bridge = (
      window as unknown as {
        FurqaanAndroid?: {
          updateMediaPosition?: (
            positionMs: number,
            durationMs: number,
            isPlaying: boolean,
            speed: number
          ) => void;
        };
      }
    ).FurqaanAndroid;
    if (!bridge?.updateMediaPosition) return;
    const durationMs =
      Number.isFinite(duration) && duration > 0 ? Math.round(duration * 1000) : 0;
    const pos = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0;
    const prev = lastAndroidPosSyncRef.current;
    // Sync on duration change, seek jumps, or every ~3 seconds
    if (
      durationMs !== prev.dur ||
      Math.abs(pos - prev.time) >= 2.5
    ) {
      lastAndroidPosSyncRef.current = { time: pos, dur: durationMs };
      bridge.updateMediaPosition(
        Math.round(pos * 1000),
        durationMs,
        isPlaying,
        playbackRate
      );
    }
  }, [currentTime, currentTrack, duration, isPlaying, playbackRate]);

  useEffect(() => {
    const onMediaAction = (e: Event) => {
      const action = (e as CustomEvent<string>).detail;
      const audio = audioRef.current;
      if (action === "play" && audio && audio.paused) togglePlayPause();
      else if (action === "pause" && audio && !audio.paused) togglePlayPause();
      else if (action === "next") playNext();
      else if (action === "prev") playPrev();
      else if (action.startsWith("seek:")) {
        const sec = Number(action.slice(5));
        if (Number.isFinite(sec)) seekTo(sec);
      }
    };
    window.addEventListener("furqaan:media-action", onMediaAction);
    return () => window.removeEventListener("furqaan:media-action", onMediaAction);
  }, [playNext, playPrev, seekTo, togglePlayPause]);

  // Global keyboard shortcuts (Spacebar play/pause, Left/Right seek ±10s, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentTrack) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        const audio = audioRef.current;
        if (audio) seekTo(Math.min(audio.duration || 0, audio.currentTime + 10));
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        const audio = audioRef.current;
        if (audio) seekTo(Math.max(0, audio.currentTime - 10));
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentTrack, seekTo, toggleMute, togglePlayPause]);

  const setSleepTimer = useCallback((mode: SleepTimerMode) => {
    setSleepTimerMode(mode);
    if (typeof mode === "number") {
      setSleepEndAt(Date.now() + mode * 60_000);
      setSleepRemainingSecs(mode * 60);
    } else {
      setSleepEndAt(null);
      setSleepRemainingSecs(null);
    }
  }, []);

  useEffect(() => {
    if (typeof sleepTimerMode !== "number" || !sleepEndAt) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000));
      setSleepRemainingSecs(rem);
      if (rem <= 0) {
        window.clearInterval(id);
        const audio = audioRef.current;
        if (audio && !audio.paused) {
          audio.pause();
          setIsPlaying(false);
        }
        setSleepTimerMode("off");
        setSleepEndAt(null);
        setSleepRemainingSecs(null);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepEndAt, sleepTimerMode]);

  return {
    state: {
      currentTrack,
      queue,
      queueIndex,
      isPlaying,
      isBuffering,
      currentTime,
      duration,
      volume,
      isMuted,
      playbackRate,
      shuffle,
      repeat,
      sleepTimerMode,
      sleepRemainingSecs,
      error,
    } as AudioPlayerState,
    playQueue,
    togglePlayPause,
    playNext,
    playPrev,
    seekTo,
    changeVolume,
    toggleMute,
    changePlaybackRate,
    toggleShuffle: () => setShuffle((s) => !s),
    cycleRepeat,
    setSleepTimer,
    insertPlayNext,
    enqueueTrack,
    moveQueueItem,
    removeQueueItem,
    clearQueue,
  };
}
