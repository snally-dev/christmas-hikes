import { challenge, type Challenge } from "../data/hikes";
import { feelingOptions } from "./labels";
import { challengeDate, isCalendarDate, previousTrailMaster } from "./season";
import type {
  AdventureRecord,
  ChallengeKeepsake,
  Discovery,
  StorageEnvelope,
  TrailMasterAward,
  Weather,
} from "../types";

const storageKey = (year: number) => `snally.christmas-hikes.${year}`;
export const STORAGE_KEY = storageKey(challenge.year);
export const SCHEMA_VERSION = 1 as const;

const feelings = new Set<string>(feelingOptions.map((option) => option.value));
const weatherValues: Weather[] = ["sunny", "cloudy", "windy", "rainy", "snowy", "cold"];
const discoveryValues: Discovery[] = [
  "wildlife",
  "animal_tracks",
  "beautiful_view",
  "history",
  "water",
  "rocks",
  "mysterious",
  "unexpected",
];

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || (typeof value === "string" && value.length <= 5000);
const isTimeString = (value: unknown): value is string =>
  typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isIsoString = (value: unknown): value is string =>
  typeof value === "string" && !Number.isNaN(Date.parse(value));
const isFiniteInRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;

export function validateRecord(value: unknown, edition = challenge): value is AdventureRecord {
  if (!isObject(value)) return false;
  const validHikeId =
    typeof value.hikeId === "number" &&
    ((edition.year === 2026 && value.hikeId === 1) ||
      edition.hikes.some((hike) => hike.id === value.hikeId));
  const validArrays =
    Array.isArray(value.weather) &&
    value.weather.every((item) => weatherValues.includes(item as Weather)) &&
    Array.isArray(value.discoveries) &&
    value.discoveries.every((item) => discoveryValues.includes(item as Discovery));
  return Boolean(
    validHikeId &&
    typeof value.completed === "boolean" &&
    validArrays &&
    typeof value.passportStampCollected === "boolean" &&
    (value.juniorRangerBadgeEarned === undefined ||
      typeof value.juniorRangerBadgeEarned === "boolean") &&
    typeof value.completedEntireHike === "boolean" &&
    (value.spottedFourSquirrels === undefined || typeof value.spottedFourSquirrels === "boolean") &&
    (value.secondMissionCompleted === undefined ||
      typeof value.secondMissionCompleted === "boolean") &&
    (value.missionsCompleted === undefined ||
      (Array.isArray(value.missionsCompleted) &&
        value.missionsCompleted.every((item) => typeof item === "boolean"))) &&
    (value.missionProgressVersion === undefined ||
      (typeof value.missionProgressVersion === "number" &&
        Number.isInteger(value.missionProgressVersion) &&
        value.missionProgressVersion >= 1)) &&
    (value.legacyMissionCompletions === undefined ||
      (isObject(value.legacyMissionCompletions) &&
        typeof value.legacyMissionCompletions.version === "number" &&
        Number.isInteger(value.legacyMissionCompletions.version) &&
        Array.isArray(value.legacyMissionCompletions.completed) &&
        value.legacyMissionCompletions.completed.every((item) => typeof item === "boolean"))) &&
    (value.missionCompleted === undefined || typeof value.missionCompleted === "boolean") &&
    (value.plannedDate === undefined || isCalendarDate(value.plannedDate)) &&
    (value.completedDate === undefined || isCalendarDate(value.completedDate)) &&
    (value.startTime === undefined || isTimeString(value.startTime)) &&
    (value.endTime === undefined || isTimeString(value.endTime)) &&
    (value.actualDistanceMiles === undefined ||
      isFiniteInRange(value.actualDistanceMiles, 0, 100)) &&
    (value.durationMinutes === undefined || isFiniteInRange(value.durationMinutes, 0, 1440)) &&
    (value.temperatureF === undefined || isFiniteInRange(value.temperatureF, -100, 150)) &&
    (value.feeling === undefined ||
      value.feelings !== undefined ||
      (typeof value.feeling === "string" && feelings.has(value.feeling))) &&
    (value.feelings === undefined ||
      (Array.isArray(value.feelings) &&
        value.feelings.every((item) => typeof item === "string" && feelings.has(item)))) &&
    (value.rating === undefined ||
      (Number.isInteger(value.rating) && isFiniteInRange(value.rating, 1, 5))) &&
    isOptionalString(value.favoritePart) &&
    isOptionalString(value.biggestSurprise) &&
    (value.wouldHikeAgain === undefined || typeof value.wouldHikeAgain === "boolean") &&
    isOptionalString(value.notes) &&
    (value.createdAt === undefined || isIsoString(value.createdAt)) &&
    (value.updatedAt === undefined || isIsoString(value.updatedAt)),
  );
}

function normalizeRecord(input: unknown, edition: Challenge): AdventureRecord {
  if (!isObject(input)) throw new Error("Invalid adventure record.");
  const { feeling, ...rest } = input;
  // An explicit array, including [], always wins over the old single choice.
  const record = {
    weather: [],
    discoveries: [],
    passportStampCollected: false,
    completedEntireHike: false,
    ...rest,
    ...(rest.feelings === undefined && feeling !== undefined ? { feelings: [feeling] } : {}),
  };
  if (!validateRecord(record, edition))
    throw new Error("Some adventure records are missing or invalid.");
  return record;
}

function validateAward(value: unknown, edition: Challenge): value is TrailMasterAward {
  if (!isObject(value) || !isObject(value.stats)) return false;
  const { adventures, bonusAdventures, miles, stamps } = value.stats;
  return (
    edition.year === 2026 &&
    isCalendarDate(value.date) &&
    value.date >= edition.startDate &&
    value.date <= edition.endDate &&
    adventures === edition.goal &&
    isFiniteInRange(bonusAdventures, 0, 1) &&
    Number.isInteger(bonusAdventures) &&
    isFiniteInRange(miles, 0, 100 * (adventures + bonusAdventures)) &&
    isFiniteInRange(stamps, 0, adventures + bonusAdventures) &&
    Number.isInteger(stamps)
  );
}

export function parseBackup(value: unknown, edition: Challenge = challenge): StorageEnvelope {
  if (!isObject(value)) throw new Error("This file is not a Six Hikes backup.");
  if (
    value.schemaVersion !== SCHEMA_VERSION ||
    (value.lineupVersion !== undefined && value.lineupVersion !== 2)
  )
    throw new Error("This backup uses an unsupported format.");
  if (value.challengeYear !== edition.year)
    throw new Error("This backup belongs to a different challenge year.");
  if (!Array.isArray(value.records))
    throw new Error("Some adventure records are missing or invalid.");
  const records = value.records.map((record) => normalizeRecord(record, edition));
  const ids = records.map((record) => record.hikeId);
  if (new Set(ids).size !== ids.length)
    throw new Error("This backup contains duplicate adventures.");
  if (value.previousAward !== undefined && !validateAward(value.previousAward, edition))
    throw new Error("Invalid Trail Master certificate.");
  if (!isOptionalString(value.finalMemory) || (value.finalMemory?.length ?? 0) > 300)
    throw new Error("Invalid challenge memory.");
  const previousAward =
    value.previousAward ??
    (value.lineupVersion === undefined
      ? previousTrailMaster(edition, records, challengeDate(edition.timeZone))
      : undefined);
  return {
    schemaVersion: SCHEMA_VERSION,
    challengeYear: edition.year,
    lineupVersion: 2,
    records,
    previousAward,
    finalMemory: value.finalMemory,
  };
}

export function loadRecords(edition = challenge): ChallengeKeepsake & {
  records: AdventureRecord[];
  warning?: string;
} {
  try {
    const raw = localStorage.getItem(storageKey(edition.year));
    if (raw === null) return { records: [] };
    return parseBackup(JSON.parse(raw), edition);
  } catch {
    return {
      records: [],
      warning:
        "Saved adventure data could not be read. Saving is paused to protect it. Reload or restore a valid backup in Settings.",
    };
  }
}

function envelope(
  records: AdventureRecord[],
  edition: Challenge,
  keepsake: ChallengeKeepsake = {},
) {
  return parseBackup(
    {
      schemaVersion: SCHEMA_VERSION,
      challengeYear: edition.year,
      lineupVersion: 2,
      records,
      previousAward: keepsake.previousAward,
      finalMemory: keepsake.finalMemory,
    },
    edition,
  );
}

export function saveRecords(
  records: AdventureRecord[],
  edition = challenge,
  keepsake: ChallengeKeepsake = {},
): void {
  const validated = envelope(records, edition, keepsake);
  try {
    localStorage.setItem(storageKey(edition.year), JSON.stringify(validated));
  } catch {
    throw new Error(
      "This device could not save your adventure. Check that browser storage is available and has space.",
    );
  }
}

export function createExport(
  records: AdventureRecord[],
  edition = challenge,
  keepsake: ChallengeKeepsake = {},
): string {
  return JSON.stringify(
    { ...envelope(records, edition, keepsake), exportedAt: new Date().toISOString() },
    null,
    2,
  );
}

export function calculateDuration(startTime?: string, endTime?: string): number | undefined {
  if (!startTime || !endTime || !isTimeString(startTime) || !isTimeString(endTime))
    return undefined;
  const [startHours, startMinutes] = startTime.split(":").map(Number);
  const [endHours, endMinutes] = endTime.split(":").map(Number);
  const start = startHours * 60 + startMinutes;
  const end = endHours * 60 + endMinutes;
  return end >= start ? end - start : end + 1440 - start;
}

export const formatDuration = (minutes?: number) => {
  if (minutes === undefined) return "";
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `${remainder} min`;
  return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
};

export const formatDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric", year: "numeric" }).format(
        date,
      );
};
