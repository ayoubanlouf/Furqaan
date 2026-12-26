import photoMap from "./reciterPhotoMap.json";

const PHOTO_BY_ID = photoMap as Record<string, string>;

export function getReciterPhotoUrl(reciterId: number): string | undefined {
  return PHOTO_BY_ID[String(reciterId)];
}
