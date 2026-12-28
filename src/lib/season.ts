import type { Challenge } from "../data/hikes";
import type { AdventureRecord, TrailMasterAward } from "../types";

const DAY_MS = 86_400_000;
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function challengeDate(timeZone: string, instant = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function summarize(records: readonly AdventureRecord[], hikes: Challenge["hikes"]) {
  const actualMiles = records.reduce((sum, record) => sum + (record.actualDistanceMiles ?? 0), 0);
  const plannedMiles = records.reduce(
    (sum, record) =>
      sum +
      (record.actualDistanceMiles === undefined
        ? (() => {
            const hike = hikes.find((item) => item.id === record.hikeId);
            return record.completed
              ? (hike?.completedDistanceMiles ?? hike?.distanceMiles ?? 0)
              : (hike?.distanceMiles ?? 0);
          })()
        : 0),
    0,
  );
  const completedIds = new Set(records.map((record) => record.hikeId));
  return {
    adventures: hikes.filter((hike) => !hike.optional && completedIds.has(hike.id)).length,
    bonusAdventures: hikes.filter((hike) => hike.optional && completedIds.has(hike.id)).length,
    miles: actualMiles + plannedMiles,
    actualMiles,
    plannedMiles,
    stamps: records.filter((record) => record.passportStampCollected).length,
  };
}

// Earlier releases derived the certificate from completed records. Only reconstruct it
// while reading a pre-South Mountain journal, never after adding a new bonus hike.
export function previousTrailMaster(
  edition: Challenge,
  records: AdventureRecord[],
  today: string,
): TrailMasterAward | undefined {
  if (edition.year !== 2026 || records.some((record) => record.hikeId === 9)) return;
  const eligible = records.filter(
    ({ completed, completedDate }) =>
      completed &&
      isCalendarDate(completedDate) &&
      completedDate >= edition.startDate &&
      completedDate <= edition.endDate &&
      completedDate <= today,
  );
  // Catoctin Furnace replaced Antietam as a requirement. Before Cunningham
  // Falls, the sixth hike was Weverton Cliffs (retired ID 1).
  const furnace = records.some((record) => record.hikeId === 8);
  const sixth = furnace || records.some((record) => record.hikeId === 7) ? 7 : 1;
  const ids = [3, 2, 5, 6, furnace ? 8 : 4, sixth];
  const required = eligible.filter((record) => ids.includes(record.hikeId));
  if (required.length !== edition.goal) return;
  const bonus = eligible.filter((record) => furnace && record.hikeId === 4);
  const counted = [...required, ...bonus];
  const { miles, stamps } = summarize(counted, edition.hikes);
  const retired = required.find((record) => record.hikeId === 1);
  return {
    date: required
      .map((record) => record.completedDate!)
      .sort()
      .at(-1)!,
    stats: {
      adventures: required.length,
      bonusAdventures: bonus.length,
      stamps,
      miles: miles + (retired && retired.actualDistanceMiles === undefined ? 2 : 0),
    },
  };
}

export function seasonStatus(
  edition: Challenge,
  records: readonly AdventureRecord[],
  today: string,
  previousAward?: TrailMasterAward,
) {
  const { startDate, endDate, goal, hikes } = edition;
  const completed = hikes
    .filter((hike) => !hike.optional)
    .flatMap((hike) => {
      const record = records.find((item) => item.hikeId === hike.id && item.completed);
      return record ? [record] : [];
    });
  const eligible = completed.filter(
    ({ completedDate }) =>
      isCalendarDate(completedDate) &&
      completedDate >= startDate &&
      completedDate <= endDate &&
      completedDate <= today,
  );
  const eligibleBonus = hikes
    .filter((hike) => hike.optional)
    .flatMap((hike) => {
      const record = records.find((item) => item.hikeId === hike.id && item.completed);
      return record &&
        isCalendarDate(record.completedDate) &&
        record.completedDate >= startDate &&
        record.completedDate <= endDate &&
        record.completedDate <= today
        ? [record]
        : [];
    });
  const master =
    previousAward ??
    (eligible.length >= goal
      ? {
          date: eligible.map((record) => record.completedDate!).sort()[goal - 1],
          stats: summarize([...eligible, ...eligibleBonus], hikes),
        }
      : undefined);

  return {
    phase: master
      ? "master"
      : today < startDate
        ? "before"
        : today > endDate
          ? "after"
          : today === endDate
            ? "final"
            : "open",
    daysUntil: Math.max(0, dayNumber(startDate) - dayNumber(today)),
    daysRemaining: today < startDate ? 0 : Math.max(0, dayNumber(endDate) - dayNumber(today) + 1),
    stats: summarize(
      hikes.flatMap((hike) => {
        const record = records.find((item) => item.hikeId === hike.id && item.completed);
        return record ? [record] : [];
      }),
      hikes,
    ),
    remainingMiles:
      Math.round(
        hikes.reduce(
          (sum, hike) =>
            hike.optional
              ? sum
              : sum +
                (completed.some((record) => record.hikeId === hike.id) ? 0 : hike.distanceMiles),
          0,
        ) * 100,
      ) / 100,
    master,
  } as const;
}
