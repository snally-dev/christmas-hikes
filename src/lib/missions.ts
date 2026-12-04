import type { AdventureDefinition, AdventureRecord } from "../types";

export const MISSION_PROGRESS_VERSION = 2;

// Maps the previous five-mission lists to matching objectives in the current plans.
const legacyMissionIndexes: Record<number, (number | null)[]> = {
  1: [0, 2, null, 1, 4],
  2: [0, 1, 2, null, null],
  4: [0, 1, null, 2, 3],
  5: [4, 2, 3, 0, null],
  6: [1, 2, 3, 3, 4],
};
const legacyFieldIndexes: Record<number, [number, number]> = { 1: [0, 3] };

export function missionChecksFor(hike: AdventureDefinition, record?: AdventureRecord): boolean[] {
  const count = hike.missions?.length ?? 2;
  if (!record) return Array(count).fill(false);

  const saved = record.missionsCompleted;
  if (
    saved &&
    hike.id in legacyMissionIndexes &&
    record.missionProgressVersion !== MISSION_PROGRESS_VERSION
  ) {
    const mapping = legacyMissionIndexes[hike.id];
    if (saved.length >= mapping.length) {
      return mapping.map((previousIndex) =>
        previousIndex === null ? false : (saved[previousIndex] ?? false),
      );
    }
    if (saved.length <= 2) {
      const checks = Array(count).fill(false) as boolean[];
      const [first, second] = legacyFieldIndexes[hike.id] ?? [0, 1];
      checks[first] = saved[0] ?? false;
      checks[second] = saved[1] ?? false;
      return checks;
    }
  }
  if (saved) return Array.from({ length: count }, (_, index) => saved[index] ?? false);

  const checks = Array(count).fill(false) as boolean[];
  const [first, second] =
    record.missionProgressVersion === MISSION_PROGRESS_VERSION
      ? [0, 1]
      : (legacyFieldIndexes[hike.id] ?? [0, 1]);
  checks[first] = record.missionCompleted ?? false;
  checks[second] = record.secondMissionCompleted ?? false;
  return checks;
}

export function legacyMissionChecksFor(record: AdventureRecord | undefined) {
  if (
    !record?.missionsCompleted ||
    !(record.hikeId in legacyMissionIndexes) ||
    record.missionProgressVersion === MISSION_PROGRESS_VERSION
  )
    return undefined;
  return { version: 1, completed: [...record.missionsCompleted] };
}
