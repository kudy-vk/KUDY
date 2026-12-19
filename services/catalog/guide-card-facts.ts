// #217: public cover references use the same /content/bundle convention
// as web publicAttribution. Only the matching public route version is read.
import { isSafeRel } from "../safe-path.ts";

export function publicCoverPath(cover: unknown, routeId: string, version: string): string | null {
  if (typeof cover !== "string" || !cover.startsWith("/content/")) return null;
  const rel = cover.slice("/content/".length);
  if (!isSafeRel(rel) || !rel.startsWith("bundle/" + routeId + "/" + version + "/")) return null;
  if (!/^[a-zA-Z0-9._/-]+$/.test(rel) || !/\.(webp|png|jpe?g)$/i.test(rel)) return null;
  if (rel.split("/").some(part => part === "private" || part === "extended")) return null;
  return rel;
}

export interface PublicGuideCardFacts {
  durationMin: number | null;
  stopCount: number | null;
  coverPath: string | null;
}

export function validPublicGuideFacts(value: unknown, routeId: string, version: string): value is PublicGuideCardFacts {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return Object.keys(v).every(key => ["durationMin", "stopCount", "coverPath"].includes(key)) &&
    (v.durationMin === null || (typeof v.durationMin === "number" && Number.isInteger(v.durationMin) && v.durationMin >= 1 && v.durationMin <= 1440)) &&
    (v.stopCount === null || (typeof v.stopCount === "number" && Number.isInteger(v.stopCount) && v.stopCount >= 0 && v.stopCount <= 200)) &&
    (v.coverPath === null || (typeof v.coverPath === "string" && publicCoverPath("/content/" + v.coverPath, routeId, version) === v.coverPath));
}
