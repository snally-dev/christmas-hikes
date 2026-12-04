import type { AdventureDefinition, AdventureRecord } from "../types";

export const MISSION_PROGRESS_VERSION = 4;

type PreviousIndex = number | number[] | null;
type MissionIndexMap = Record<number, PreviousIndex[]>;

// Maps version 1 five-mission lists to the version 2 lists.
const legacyMissionIndexes: Record<number, (number | null)[]> = {
  1: [0, 2, null, 1, 4],
  2: [0, 1, 2, null, null],
  4: [0, 1, null, 2, 3],
  5: [4, 2, 3, 0, null],
  6: [1, 2, 3, 3, 4],
};

// Maps each version 4 mission to its matching version 3 mission. A list means
// the new mission combines more than one previous objective.
const version3MissionIndexes: MissionIndexMap = {
  1: [0, 2, null, 1, 4],
  2: [0, null, [1, 2], null, 4],
  3: [0, 1, 2, 3, 4],
  4: [1, 0, 3, 4, null],
  5: [0, 1, 2, 3, 4],
  6: [0, [2, 3], null, null, 4],
};

// Maps each version 3 mission to its matching mission from version 2.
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

function indexList(index: PreviousIndex | undefined): number[] {
  if (index === null || index === undefined) return [];
  return Array.isArray(index) ? index : [index];
}

function composeIndexes(
  currentToIntermediate: PreviousIndex[],
  intermediateToPrevious?: (number | null)[],
): PreviousIndex[] {
  if (!intermediateToPrevious) return currentToIntermediate;
  return currentToIntermediate.map((entry) => {
    const previous = indexList(entry).flatMap((intermediateIndex) =>
      indexList(intermediateToPrevious[intermediateIndex]),
    );
    const unique = [...new Set(previous)];
    return unique.length === 0 ? null : unique.length === 1 ? unique[0] : unique;
  });
}

function previousIndexesFor(hikeId: number, version: number): PreviousIndex[] | undefined {
  const currentToVersion3 = version3MissionIndexes[hikeId];
  if (!currentToVersion3) return undefined;
  if (version === 3) return currentToVersion3;

  const currentToVersion2 = composeIndexes(currentToVersion3, version2MissionIndexes[hikeId]);
  if (version === 2) return currentToVersion2;
  if (version === 1) return composeIndexes(currentToVersion2, legacyMissionIndexes[hikeId]);
  return undefined;
}

function currentIndexForVersion3(hikeId: number, previousIndex: number): number | null {
  const currentIndexes = version3MissionIndexes[hikeId] ?? [0, 1, 2, 3, 4];
  const currentIndex = currentIndexes.findIndex((entry) =>
    indexList(entry).includes(previousIndex),
  );
  return currentIndex === -1 ? null : currentIndex;
}

function fieldIndexesFor(hikeId: number, version: number): [number | null, number | null] {
  if (version === MISSION_PROGRESS_VERSION) return [0, 1];
  const version3Fields =
    version === 3
      ? [0, 1]
      : version === 2
        ? (version2FieldIndexes[hikeId] ?? [0, 1])
        : (legacyFieldIndexes[hikeId] ?? [0, 1]);
  return [
    currentIndexForVersion3(hikeId, version3Fields[0]),
    currentIndexForVersion3(hikeId, version3Fields[1]),
  ];
}

export function missionChecksFor(hike: AdventureDefinition, record?: AdventureRecord): boolean[] {
  const count = hike.missions?.length ?? 2;
  if (!record) return Array(count).fill(false);

  const saved = record.missionsCompleted;
  if (saved && record.missionProgressVersion !== MISSION_PROGRESS_VERSION) {
    const version = record.missionProgressVersion ?? 1;
    const mapping = previousIndexesFor(hike.id, version);
    if (mapping) {
      if (saved.length >= 3) {
        return mapping.map((previousIndexes) =>
          indexList(previousIndexes).some((index) => saved[index] ?? false),
        );
      }
      if (saved.length <= 2) {
        const checks = Array(count).fill(false) as boolean[];
        const [first, second] = fieldIndexesFor(hike.id, version);
        if (first !== null) checks[first] ||= saved[0] ?? false;
        if (second !== null) checks[second] ||= saved[1] ?? false;
        return checks;
      }
    }
  }
  if (saved) return Array.from({ length: count }, (_, index) => saved[index] ?? false);

  const checks = Array(count).fill(false) as boolean[];
  const [first, second] = fieldIndexesFor(hike.id, record.missionProgressVersion ?? 1);
  if (first !== null) checks[first] ||= record.missionCompleted ?? false;
  if (second !== null) checks[second] ||= record.secondMissionCompleted ?? false;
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
