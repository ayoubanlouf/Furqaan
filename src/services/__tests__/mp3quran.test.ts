import { describe, expect, it } from "vitest";
import { SURAHS } from "../../data/surahs";
import {
  buildSurahAudioUrl,
  isFeaturedReciter,
  makeTrackKey,
  mergeReciterCatalog,
  parseSurahList,
} from "../mp3quran";

describe("mp3quran catalog helpers", () => {
  it("contains all 114 surahs in order", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS[0].number).toBe(1);
    expect(SURAHS[0].transliteration).toBe("Al-Fatihah");
    expect(SURAHS[113].number).toBe(114);
    expect(SURAHS[113].transliteration).toBe("An-Nas");
  });

  it("parses comma-separated surah lists safely", () => {
    expect(parseSurahList("1, 2, 36, 114")).toEqual([1, 2, 36, 114]);
    expect(parseSurahList("0, 115, abc, 18")).toEqual([18]);
    expect(parseSurahList("")).toEqual([]);
  });

  it("builds 3-digit padded MP3 URLs", () => {
    expect(buildSurahAudioUrl("https://server11.mp3quran.net/maher/", 1)).toBe(
      "https://server11.mp3quran.net/maher/001.mp3"
    );
    expect(buildSurahAudioUrl("https://server11.mp3quran.net/maher", 67)).toBe(
      "https://server11.mp3quran.net/maher/067.mp3"
    );
  });

  it("merges English and Arabic reciter lists and computes maxSurahs", () => {
    const merged = mergeReciterCatalog(
      [
        {
          id: 102,
          name: "Maher Al Muaiqly",
          letter: "M",
          moshaf: [
            {
              id: 1,
              name: "Hafs",
              server: "https://server11.mp3quran.net/maher/",
              surah_total: 3,
              surah_list: "1,2,3",
            },
          ],
        },
      ],
      [{ id: 102, name: "ماهر المعيقلي", moshaf: [] }]
    );

    expect(merged).toHaveLength(1);
    expect(merged[0].nameAr).toBe("ماهر المعيقلي");
    expect(merged[0].maxSurahs).toBe(3);
    expect(isFeaturedReciter(merged[0])).toBe(true);
    expect(makeTrackKey(102, 1, 2)).toBe("102:1:2");
  });
});
