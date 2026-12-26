const PHOTO_RULES: { allOf?: string[]; anyOf?: string[]; path: string }[] = [
  { anyOf: ["alafasy", "afasy"], path: "/reciters/alafasy.jpg" },
  { allOf: ["maher"], anyOf: ["muaiqly", "meaqli"], path: "/reciters/maher.jpg" },
  { anyOf: ["sudais"], path: "/reciters/sudais.jpg" },
  { anyOf: ["shuraim"], path: "/reciters/shuraim.jpg" },
  { anyOf: ["abdulbasit", "abdul basit", "abdussamad"], path: "/reciters/abdulbasit.jpg" },
  { anyOf: ["minshawi", "menshawy"], path: "/reciters/minshawi.jpg" },
  { anyOf: ["husary", "hussary"], path: "/reciters/husary.jpg" },
  { allOf: ["yasser"], anyOf: ["dosari", "dossari", "dussary"], path: "/reciters/dosari.jpg" },
];

export function getReciterPhotoUrl(reciterName: string): string | undefined {
  const lower = reciterName.toLowerCase();
  for (const rule of PHOTO_RULES) {
    const allOk = !rule.allOf || rule.allOf.every((kw) => lower.includes(kw));
    const anyOk = !rule.anyOf || rule.anyOf.some((kw) => lower.includes(kw));
    if (allOk && anyOk) {
      return rule.path;
    }
  }
  return undefined;
}
