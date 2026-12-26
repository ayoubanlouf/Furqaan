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
});
