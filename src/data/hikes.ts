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
  .map((edition) => {
    const required = edition.hikes.filter((hike) => !hike.optional);
    return {
      ...edition,
      targetMiles:
        Math.round(required.reduce((total, hike) => total + hike.distanceMiles, 0) * 100) / 100,
      targetElevationGainFeet: required.reduce(
        (total, hike) => total + (hike.elevationGainFeet ?? 0),
        0,
      ),
      targetElevationGainKnownHikes: required.filter((hike) => hike.elevationGainFeet !== undefined)
        .length,
    };
  })
  .sort((a, b) => b.year - a.year);
export const challenge = editions[0];
export const hikes = challenge.hikes;
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const badgeUrl = (filename: string) => assetUrl(`badges/${filename}`);
export const directionsUrl = (hike: AdventureDefinition, destination?: string) => {
  const target =
    destination ??
    hike.drivingDestination ??
    `${hike.trailhead.coordinates.latitude},${hike.trailhead.coordinates.longitude}`;
  return `https://maps.apple.com/directions?destination=${encodeURIComponent(target)}&mode=driving`;
};
