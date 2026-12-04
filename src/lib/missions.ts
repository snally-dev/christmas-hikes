import type { AdventureDefinition, AdventureRecord } from "../types";

export const MISSION_PROGRESS_VERSION = 3;

// Maps version 1 five-mission lists to the version 2 lists.
const legacyMissionIndexes: Record<number, (number | null)[]> = {
  1: [0, 2, null, 1, 4],
  2: [0, 1, 2, null, null],
  4: [0, 1, null, 2, 3],
  5: [4, 2, 3, 0, null],
  6: [1, 2, 3, 3, 4],
};

// Maps each current mission to the matching mission from version 2.
const version2MissionIndexes: Record<number, (number | null)[]> = {
  1: [0, 1, 2, 3, 4],
  2: [0, 1, 2, 3, null],
  4: [null, 3, null, 1, 0],
  5: [3, null, 1, 2, 0],
  6: [null, 0, 1, 2, 4],
};

// Destinations for records that stored only the original two checkbox fields.
const legacyFieldIndexes: Record<number, [number, number]> = {
  1: [0, 3],
  4: [4, 3],
  5: [4, 2],
  6: [1, 2],
};
const version2FieldIndexes: Record<number, [number, number]> = {
  1: [0, 1],
  2: [0, 1],
  4: [4, 3],
  5: [4, 2],
  6: [1, 2],
};

function checksFromPrevious(indexes: (number | null)[], saved: boolean[]) {
  return indexes.map((previousIndex) =>
    previousIndex === null ? false : (saved[previousIndex] ?? false),
  );
}

function version1IndexesFor(hikeId: number) {
  const currentIndexes = version2MissionIndexes[hikeId];
  const version1Indexes = legacyMissionIndexes[hikeId];
  if (!currentIndexes) return version1Indexes;
  if (!version1Indexes) return currentIndexes;
  return currentIndexes.map((index) => (index === null ? null : (version1Indexes[index] ?? null)));
}

export function missionChecksFor(hike: AdventureDefinition, record?: AdventureRecord): boolean[] {
  const count = hike.missions?.length ?? 2;
  if (!record) return Array(count).fill(false);

  const saved = record.missionsCompleted;
  if (saved && record.missionProgressVersion !== MISSION_PROGRESS_VERSION) {
    const version = record.missionProgressVersion ?? 1;
    const mapping = version === 2 ? version2MissionIndexes[hike.id] : version1IndexesFor(hike.id);
    if (mapping) {
      if (saved.length >= 3) return checksFromPrevious(mapping, saved);
      if (saved.length <= 2) {
        const checks = Array(count).fill(false) as boolean[];
        const indexes = version === 2 ? version2FieldIndexes[hike.id] : legacyFieldIndexes[hike.id];
        const [first, second] = indexes ?? [0, 1];
        checks[first] = saved[0] ?? false;
        checks[second] = saved[1] ?? false;
        return checks;
      }
    }
  }
  if (saved) return Array.from({ length: count }, (_, index) => saved[index] ?? false);

  const checks = Array(count).fill(false) as boolean[];
  const [first, second] =
    record.missionProgressVersion === MISSION_PROGRESS_VERSION
      ? [0, 1]
      : record.missionProgressVersion === 2
        ? (version2FieldIndexes[hike.id] ?? [0, 1])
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
  return { version: record.missionProgressVersion ?? 1, completed: [...record.missionsCompleted] };
}
