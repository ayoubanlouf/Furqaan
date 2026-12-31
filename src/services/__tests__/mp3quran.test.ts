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

  it("merges English and Arabic reciter lists and deduplicates QuranicAudio qaris", () => {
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
        {
          id: 92,
          name: "Yasser Al-Dosari",
          letter: "Y",
          moshaf: [
            {
              id: 2,
              name: "Hafs",
              server: "https://server11.mp3quran.net/yasser/",
              surah_total: 114,
              surah_list: "1,2,3",
            },
          ],
        },
      ],
      [
        { id: 102, name: "ماهر المعيقلي", moshaf: [] },
        { id: 92, name: "ياسر الدوسري", moshaf: [] },
      ],
      [
        {
          id: 50,
          name: "Yasser Al Dosari",
          arabic_name: "ياسر الدوسري",
          relative_path: "yasser_ad-dussary/",
          file_formats: "mp3",
        },
        {
          id: 88,
          name: "Mostafa Ismaeel",
          arabic_name: "مصطفى إسماعيل",
          relative_path: "mostafa_ismaeel/",
          file_formats: "mp3",
        },
      ],
      []
    );

    expect(merged).toHaveLength(3);
    expect(merged[0].nameAr).toBe("ماهر المعيقلي");
    expect(merged[0].maxSurahs).toBe(3);
    expect(isFeaturedReciter(merged[0])).toBe(true);
    expect(makeTrackKey(102, 1, 2)).toBe("102:1:2");
    expect(merged.some((r) => r.name === "Mostafa Ismaeel")).toBe(true);
    expect(
      merged.filter((r) => r.name.toLowerCase().includes("dosari"))
    ).toHaveLength(1);
  });

  it("appends verified extra moshafs onto existing partial reciters and sorts by surah count", () => {
    const merged = mergeReciterCatalog(
      [
        {
          id: 500,
          name: "Sample Partial Reciter",
          letter: "S",
          moshaf: [
            {
              id: 5001,
              name: "Hafs (Partial)",
              server: "https://server.mp3quran.net/sample/",
              surah_total: 2,
              surah_list: "1,2",
            },
          ],
        },
      ],
      [{ id: 500, name: "قارئ تجريبي", moshaf: [] }],
      [],
      [
        {
          id: 200500,
          name: "Sample Partial Reciter",
          nameAr: "قارئ تجريبي",
          letter: "S",
          maxSurahs: 4,
          moshaf: [
            {
              id: 200501,
              name: "Way2Quran Hafs",
              server: "https://media.way2quran.com/sample/hafs/",
              surahTotal: 4,
              surahList: [1, 2, 3, 4],
            },
            {
              id: 200502,
              name: "Duplicate Server",
              server: "https://server.mp3quran.net/sample",
              surahTotal: 2,
              surahList: [1, 2],
            },
          ],
        },
      ]
    );

    expect(merged).toHaveLength(1);
    expect(merged[0].maxSurahs).toBe(4);
    expect(merged[0].moshaf).toHaveLength(2);
    expect(merged[0].moshaf[0].name).toBe("Way2Quran Hafs");
  });
});
