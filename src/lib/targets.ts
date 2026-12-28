import type { AdventureDefinition } from "../types";

export function requiredTargets(hikes: readonly AdventureDefinition[]) {
  const required = hikes.filter((hike) => !hike.optional);
  return {
    targetMiles:
      Math.round(required.reduce((total, hike) => total + hike.distanceMiles, 0) * 100) / 100,
    targetElevationGainFeet: required.reduce(
      (total, hike) => total + (hike.elevationGainFeet ?? 0),
      0,
    ),
    targetElevationGainKnownHikes: required.filter((hike) => hike.elevationGainFeet !== undefined)
      .length,
  };
}
