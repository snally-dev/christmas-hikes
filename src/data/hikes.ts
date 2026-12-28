import { requiredTargets } from "../lib/targets";
import edition2026 from "./2026.json";
import type { AdventureDefinition } from "../types";

export interface Challenge {
  title: string;
  year: number;
  timeZone: string;
  startLabel?: string;
  startDate: string;
  endDate: string;
  goal: number;
  targetMiles: number;
  targetElevationGainFeet?: number;
  targetElevationGainKnownHikes?: number;
  allTrailsCollectionUrl?: string;
  completionBadge: AdventureDefinition["badge"];
  hikes: AdventureDefinition[];
}

const rawEditions = [edition2026 as Challenge];
export const editions: Challenge[] = rawEditions
  .map((edition) => ({ ...edition, ...requiredTargets(edition.hikes) }))
  .sort((a, b) => b.year - a.year);
export const challenge = editions[0];
export const hikes = challenge.hikes;
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const badgeUrl = (filename: string) => assetUrl(`badges/${filename}`);
export const directionsUrl = (hike: AdventureDefinition, destination?: string) => {
  const point = hike.trailhead.coordinates;
  const target =
    destination ??
    hike.drivingDestination ??
    (point ? `${point.latitude},${point.longitude}` : hike.address);
  return `https://maps.apple.com/directions?destination=${encodeURIComponent(target)}&mode=driving`;
};
