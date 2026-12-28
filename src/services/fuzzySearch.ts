import { Reciter, SurahMeta } from "../types";

export function hasArabic(input: string): boolean {
  return /[\u0600-\u06FF]/.test(input);
}

export function arabicNormalize(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/(.)\1+/g, "$1")
    .replace(/[^\u0621-\u064A0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function phoneticNormalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`-]/g, " ")
    .replace(/\b(al|ash|el|the)\b/g, " ")
    .replace(/ou|oo|u/g, "o")
    .replace(/ee|ea|ie|y/g, "i")
    .replace(/aa/g, "a")
    .replace(/ai|ay|ei/g, "ai")
    .replace(/q/g, "k")
    .replace(/ph/g, "f")
    .replace(/(.)\1+/g, "$1")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j - 1], dp[j]) + 1;
      }
      prev = temp;
    }
  }
  return dp[b.length];
}

function scoreMatch(queryNorm: string, candidateNorm: string): number {
  if (!queryNorm || !candidateNorm) return Infinity;
  if (candidateNorm.includes(queryNorm)) return 0;
  const qJoined = queryNorm.replace(/\s+/g, "");
  const cJoined = candidateNorm.replace(/\s+/g, "");
  if (cJoined.includes(qJoined)) return 0;

  const qTokens = queryNorm.split(" ").filter(Boolean);
  const cTokens = candidateNorm.split(" ").filter(Boolean);
  let totalDist = 0;

  for (const qt of qTokens) {
    let best = Infinity;
    for (const ct of cTokens) {
      if (ct.includes(qt) || qt.includes(ct)) {
        best = Math.min(best, Math.abs(ct.length - qt.length) * 0.25);
      } else {
        best = Math.min(best, levenshtein(qt, ct));
      }
    }
    totalDist += best;
  }

  const tokenScore = totalDist / Math.max(1, qTokens.length);
  const joinedScore = levenshtein(qJoined, cJoined);
  return Math.min(tokenScore, joinedScore);
}

export function findClosestReciters(
  reciters: Reciter[],
  query: string,
  limit = 8
): Reciter[] {
  const isArabic = hasArabic(query);
  const qNorm = isArabic ? arabicNormalize(query) : phoneticNormalize(query);
  if (!qNorm || qNorm.length < 2) return [];

  const maxAllowed = Math.max(2, Math.floor(qNorm.length * 0.45));
  return reciters
    .map((r) => ({
      reciter: r,
      score: scoreMatch(
        qNorm,
        isArabic ? arabicNormalize(r.nameAr) : phoneticNormalize(r.name)
      ),
    }))
    .filter((x) => x.score <= maxAllowed)
    .sort((a, b) => a.score - b.score || b.reciter.maxSurahs - a.reciter.maxSurahs)
    .slice(0, limit)
    .map((x) => x.reciter);
}

export function findClosestSurahs(
  surahs: SurahMeta[],
  query: string,
  limit = 6
): SurahMeta[] {
  const isArabic = hasArabic(query);
  const qNorm = isArabic ? arabicNormalize(query) : phoneticNormalize(query);
  if (!qNorm || qNorm.length < 2) return [];

  const maxAllowed = Math.max(2, Math.floor(qNorm.length * 0.45));
  return surahs
    .map((s) => ({
      surah: s,
      score: isArabic
        ? scoreMatch(qNorm, arabicNormalize(s.nameAr))
        : Math.min(
            scoreMatch(qNorm, phoneticNormalize(s.transliteration)),
            scoreMatch(qNorm, phoneticNormalize(s.nameEn))
          ),
    }))
    .filter((x) => x.score <= maxAllowed)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((x) => x.surah);
}
