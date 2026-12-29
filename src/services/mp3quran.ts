import { Moshaf, Reciter, TrackRef } from "../types";
import extraRecitersData from "../data/extraReciters.json";

const CACHE_KEY = "furqaan_reciters_cache_v4";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface RawMoshaf {
  id: number;
  name: string;
  server: string;
  surah_total: number;
  surah_list: string;
}

interface RawReciter {
  id: number;
  name: string;
  letter?: string;
  moshaf: RawMoshaf[];
}

interface RawRecitersResponse {
  reciters: RawReciter[];
}

export interface RawQuranicAudioQari {
  id: number;
  name: string;
  arabic_name?: string | null;
  relative_path: string;
  file_formats?: string;
}

const FEATURED_KEYWORDS = [
  "mishary",
  "alafasy",
  "abdulbasit",
  "abdul basit",
  "sudais",
  "shuraim",
  "maher",
  "muaiqly",
  "meaqli",
  "minshawi",
  "husary",
  "dosari",
  "yasser",
  "ajmi",
  "ghamdi",
  "hudhaifi",
  "juhany",
  "baleela",
  "qatami",
  "luhaidan",
  "musaad",
  "nafis",
  "diban",
  "qazabri",
  "islam",
  "kurdi",
  "balushi",
];

export function normalizeReciterName(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’`-]/g, "")
    .replace(/\b(sheikh|shaykh|imam|dr|al|ash|el|abd|abdul)\b/g, " ")
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, "")
    .trim();
}

export function normalizeArabicName(name: string): string {
  return name
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, "")
    .trim();
}

export function parseSurahList(raw: string): number[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 114);
}

export function buildSurahAudioUrl(server: string, surahNumber: number): string {
  const base = server.endsWith("/") ? server : `${server}/`;
  const padded = String(surahNumber).padStart(3, "0");
  return `${base}${padded}.mp3`;
}

export function makeTrackKey(reciterId: number, moshafId: number, surahNumber: number): string {
  return `${reciterId}:${moshafId}:${surahNumber}`;
}

export function toTrackRef(reciter: Reciter, moshaf: Moshaf, surahNumber: number): TrackRef {
  return {
    trackKey: makeTrackKey(reciter.id, moshaf.id, surahNumber),
    reciterId: reciter.id,
    reciterName: reciter.name,
    moshafId: moshaf.id,
    moshafName: moshaf.name,
    surahNumber,
    serverUrl: moshaf.server,
  };
}

export function mergeReciterCatalog(
  engList: RawReciter[],
  arList: RawReciter[],
  quranicAudioList: RawQuranicAudioQari[] = [],
  extraList: Reciter[] = extraRecitersData as Reciter[]
): Reciter[] {
  const arMap = new Map<number, string>();
  for (const r of arList) {
    arMap.set(r.id, r.name);
  }

  const baseReciters: Reciter[] = engList
    .map((r): Reciter => {
      const moshaf: Moshaf[] = (r.moshaf || [])
        .map((m) => {
          const surahList = parseSurahList(m.surah_list);
          return {
            id: m.id,
            name: m.name,
            server: m.server,
            surahTotal: surahList.length || m.surah_total || 0,
            surahList,
          };
        })
        .filter((m) => m.surahList.length > 0 && Boolean(m.server));

      const maxSurahs = moshaf.reduce((acc, m) => Math.max(acc, m.surahList.length), 0);
      return {
        id: r.id,
        name: r.name.trim(),
        nameAr: (arMap.get(r.id) ?? r.name).trim(),
        letter: r.letter ?? r.name.charAt(0).toUpperCase(),
        moshaf,
        maxSurahs,
      };
    })
    .filter((r) => r.moshaf.length > 0);

  // Build deduplication indexes (English + Arabic)
  const seenEn = new Set<string>(baseReciters.map((r) => normalizeReciterName(r.name)));
  const seenAr = new Set<string>(
    baseReciters.map((r) => normalizeArabicName(r.nameAr)).filter(Boolean)
  );

  const full114 = Array.from({ length: 114 }, (_, i) => i + 1);

  for (const qa of quranicAudioList) {
    if (!qa.relative_path || !qa.name) continue;
    if (qa.file_formats && !qa.file_formats.toLowerCase().includes("mp3")) continue;

    const normEn = normalizeReciterName(qa.name);
    const normAr = qa.arabic_name ? normalizeArabicName(qa.arabic_name) : "";

    if ((normEn && seenEn.has(normEn)) || (normAr && seenAr.has(normAr))) {
      // Already present in MP3Quran — skip to prevent duplicate reciters
      continue;
    }

    if (normEn) seenEn.add(normEn);
    if (normAr) seenAr.add(normAr);

    const rel = qa.relative_path.replace(/^\/+/, "");
    const server = `https://download.quranicaudio.com/quran/${rel.endsWith("/") ? rel : `${rel}/`}`;

    baseReciters.push({
      id: 100000 + qa.id,
      name: qa.name.trim(),
      nameAr: (qa.arabic_name || qa.name).trim(),
      letter: qa.name.trim().charAt(0).toUpperCase(),
      moshaf: [
        {
          id: 900000 + qa.id,
          name: "QuranicAudio Complete",
          server,
          surahTotal: 114,
          surahList: full114,
        },
      ],
      maxSurahs: 114,
    });
  }

  for (const extra of extraList) {
    const normEn = normalizeReciterName(extra.name);
    const normAr = normalizeArabicName(extra.nameAr);
    if ((normEn && seenEn.has(normEn)) || (normAr && seenAr.has(normAr))) {
      continue;
    }
    if (normEn) seenEn.add(normEn);
    if (normAr) seenAr.add(normAr);
    baseReciters.push(extra);
  }

  return baseReciters;
}

export function isFeaturedReciter(reciter: Reciter): boolean {
  const lower = reciter.name.toLowerCase();
  return FEATURED_KEYWORDS.some((kw) => lower.includes(kw));
}

export async function fetchRecitersCatalog(forceRefresh = false): Promise<Reciter[]> {
  if (!forceRefresh) {
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as { ts: number; data: Reciter[] };
        if (Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.data) && parsed.data.length > 0) {
          return parsed.data;
        }
      }
    } catch {
      // ignore corrupted cache
    }
  }

  try {
    const canFetchQa =
      typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
    const [engRes, arRes, qaRes] = await Promise.all([
      fetch("https://www.mp3quran.net/api/v3/reciters?language=eng"),
      fetch("https://www.mp3quran.net/api/v3/reciters?language=ar"),
      canFetchQa
        ? fetch("https://quranicaudio.com/api/qaris").catch(() => null)
        : Promise.resolve(null),
    ]);

    if (!engRes.ok) {
      throw new Error(`MP3Quran API returned ${engRes.status}`);
    }

    const engJson = (await engRes.json()) as RawRecitersResponse;
    const arJson = arRes.ok ? ((await arRes.json()) as RawRecitersResponse) : { reciters: [] };
    const qaJson =
      qaRes && qaRes.ok ? ((await qaRes.json()) as RawQuranicAudioQari[]) : [];

    const merged = mergeReciterCatalog(
      engJson.reciters || [],
      arJson.reciters || [],
      Array.isArray(qaJson) ? qaJson : []
    );

    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: merged }));
    } catch {
      // ignore quota errors
    }

    return merged;
  } catch (err) {
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as { data: Reciter[] };
        if (Array.isArray(parsed.data) && parsed.data.length > 0) {
          return parsed.data;
        }
      }
    } catch {
      // ignore
    }
    throw err;
  }
}
