import { describe, expect, it } from "vitest";
import { SURAHS } from "../../data/surahs";
import { Reciter } from "../../types";
import { findClosestReciters, findClosestSurahs } from "../fuzzySearch";

describe("fuzzySearch", () => {
  const sampleReciters: Reciter[] = [
    {
      id: 107,
      name: "Mohammed Al-Lohaidan",
      nameAr: "محمد اللحيدان",
      letter: "M",
      moshaf: [],
      maxSurahs: 114,
    },
    {
      id: 1,
      name: "Mishary Alafasy",
      nameAr: "مشاري العفاسي",
      letter: "M",
      moshaf: [],
      maxSurahs: 114,
    },
  ];

  it("suggests Lohaidan when user searches luhaidan", () => {
    const matches = findClosestReciters(sampleReciters, "luhaidan");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].name).toBe("Mohammed Al-Lohaidan");
  });

  it("suggests Ya-Sin when user searches yaseen", () => {
    const matches = findClosestSurahs(SURAHS, "yaseen");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].number).toBe(36);
  });

  it("suggests Arabic reciters with typos or missing hamzas", () => {
    const matches = findClosestReciters(sampleReciters, "العفسي");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].id).toBe(1);
  });

  it("suggests Arabic surahs with typos or teh marbuta variants", () => {
    const matches = findClosestSurahs(SURAHS, "البقره");
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].number).toBe(2);

    const typoMatches = findClosestSurahs(SURAHS, "الفاتحه");
    expect(typoMatches.length).toBeGreaterThan(0);
    expect(typoMatches[0].number).toBe(1);
  });
});
