import { challenge } from "../data/hikes";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import {
  calculateDuration,
  createExport,
  loadRecords,
  parseBackup,
  saveRecords,
  STORAGE_KEY,
} from "./storage";
import type { AdventureRecord } from "../types";

const record: AdventureRecord = {
  hikeId: 3,
  completed: true,
  completedDate: "2026-12-01",
  actualDistanceMiles: 2.2,
  weather: ["sunny"],
  discoveries: ["beautiful_view"],
  passportStampCollected: true,
  juniorRangerBadgeEarned: false,
  completedEntireHike: true,
  createdAt: "2026-12-01T17:00:00.000Z",
  updatedAt: "2026-12-01T17:00:00.000Z",
};

beforeEach(() => localStorage.clear());

describe("local adventure storage", () => {
  it("round-trips a valid completed hike", () => {
    saveRecords([record]);
    expect(loadRecords().records).toEqual([record]);
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"challengeYear":2026');
  });

  it("rejects invalid and duplicate backup records", () => {
    const valid = JSON.parse(createExport([record]));
    expect(() => parseBackup({ ...valid, records: [{ ...record, rating: 9 }] })).toThrow(
      /invalid/i,
    );
    expect(() => parseBackup({ ...valid, records: [record, record] })).toThrow(/duplicate/i);
  });

  it("does not trust malformed stored data", () => {
    localStorage.setItem(STORAGE_KEY, "not-json");
    const result = loadRecords();
    expect(result.records).toEqual([]);
    expect(result.warning).toBeTruthy();
  });

  it("archives the retired sixth hike without discarding its journal", () => {
    const preserved = [2, 3, 4, 5, 6].map((hikeId) => ({ ...record, hikeId }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        challengeYear: 2026,
        records: [...preserved, { ...record, hikeId: 1 }],
      }),
    );
    const all = [...preserved, { ...record, hikeId: 1 }];
    expect(loadRecords().records).toEqual(all);
    expect(parseBackup(JSON.parse(createExport(all))).records).toEqual(all);
  });

  it("preserves completed Blue Blazes and Monocacy journals, including unmodeled photo fields", () => {
    const preserved = [2, 3].map((hikeId) => ({
      ...record,
      hikeId,
      completedDate: hikeId === 2 ? "2026-12-06" : "2026-11-29",
      actualDistanceMiles: hikeId === 2 ? 2.4 : 2.7,
      photos: [`${hikeId}-trail-photo.webp`],
      earnedBadge: true,
    }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 1, challengeYear: 2026, records: preserved }),
    );
    expect(loadRecords().records).toEqual(preserved);
  });
});

describe("duration calculation", () => {
  it("calculates same-day and overnight durations", () => {
    expect(calculateDuration("09:30", "12:00")).toBe(150);
    expect(calculateDuration("23:45", "00:15")).toBe(30);
    expect(calculateDuration(undefined, "12:00")).toBeUndefined();
  });
});

it("keeps annual journals separate and restores a legacy edition backup", () => {
  const future = { ...challenge, year: 2027 };
  saveRecords([record]);
  saveRecords([{ ...record, missionCompleted: true }], future);
  expect(loadRecords().records).toEqual([record]);
  expect(loadRecords(future).records[0].missionCompleted).toBe(true);
  expect(parseBackup(JSON.parse(createExport([record]))).records).toEqual([record]);
  expect(() => parseBackup(JSON.parse(createExport([record], future)))).toThrow(
    /different challenge year/,
  );
});

describe("journal upgrades", () => {
  const legacy = (records: unknown[]) => ({ schemaVersion: 1, challengeYear: 2026, records });
  it("reads sparse, mixed and cleared legacy choices without writing on launch", () => {
    const raw = JSON.stringify(
      legacy([
        { hikeId: 3, feeling: "proud", completed: true },
        { ...record, hikeId: 7, feeling: "happy", feelings: [] },
        { ...record, hikeId: 8, feeling: "tired", feelings: ["amazing", "disliked"] },
        { ...record, hikeId: 4 },
      ]),
    );
    localStorage.setItem(STORAGE_KEY, raw);
    const { records } = loadRecords();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
    expect(records.map((r) => r.feelings)).toEqual([
      ["proud"],
      [],
      ["amazing", "disliked"],
      undefined,
    ]);
    expect(records.every((r) => r.completed && !("feeling" in r))).toBe(true);
    saveRecords(records);
    expect(loadRecords().records).toEqual(records);
    expect(parseBackup(JSON.parse(createExport(records))).records).toEqual(records);
  });

  it("round-trips unrelated data and legacy mission history through JSON", () => {
    const full = {
      ...record,
      plannedDate: "2026-11-30",
      durationMinutes: 96,
      rating: 3,
      weather: ["cold"],
      juniorRangerBadgeEarned: true,
      missionsCompleted: [true, false, true, false, true],
      legacyMissionCompletions: { version: 1, completed: [true, false] },
      missionProgressVersion: 4,
      notes: "Ice",
      favoritePart: "The trail",
      biggestSurprise: "A fox",
      earnedBadge: true,
      photos: ["example.webp"],
      certificate: { year: 2026 },
    };
    const backup = parseBackup(legacy([{ ...full, feeling: "tired" }]));
    const restored = parseBackup(JSON.parse(createExport(backup.records)));
    expect(restored.records).toEqual([{ ...full, feelings: ["tired"] }]);
  });

  it.each([
    { feelings: "proud" },
    { feelings: [null] },
    { feelings: ["unknown"] },
    { feeling: "bad" },
    { hikeId: 99 },
    { updatedAt: "bad" },
  ])("rejects an entire invalid backup for %j", (bad) => {
    expect(() => parseBackup(legacy([record, { ...record, hikeId: 7, ...bad }]))).toThrow(
      /invalid/,
    );
  });
});

it("preserves legacy certificates through backup restore without granting new ones for bonus visits", () => {
  vi.setSystemTime(new Date("2027-01-08T12:00:00Z"));
  try {
    const records = [3, 2, 5, 6, 8, 7, 4].map((hikeId) => ({ ...record, hikeId }));
    const old = parseBackup({ schemaVersion: 1, challengeYear: 2026, records });
    expect(old.previousAward).toMatchObject({
      date: "2026-12-01",
      stats: { adventures: 6, bonusAdventures: 1, stamps: 7 },
    });
    const restored = parseBackup(JSON.parse(createExport(old.records, challenge, old)));
    saveRecords(restored.records, challenge, restored);
    expect(loadRecords().previousAward).toEqual(old.previousAward);
    saveRecords(records);
    expect(loadRecords().previousAward).toBeUndefined();
    expect(parseBackup(JSON.parse(createExport(records))).previousAward).toBeUndefined();
    expect(
      parseBackup({ schemaVersion: 1, challengeYear: 2026, records: records.slice(0, 5) })
        .previousAward,
    ).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});

it("keeps the closing memory and the original certificate through backup and restore", () => {
  const previousAward = {
    date: "2026-12-30",
    stats: { adventures: 6, bonusAdventures: 0, miles: 11, stamps: 1 },
  };
  const keepsake = { previousAward, finalMemory: "Looking for white blazes" };
  const exported = JSON.parse(createExport([record], challenge, keepsake));
  const backup = parseBackup(exported);
  saveRecords(backup.records, challenge, backup);
  expect(loadRecords()).toMatchObject({ ...keepsake, records: [record] });
  for (const finalMemory of [false, "x".repeat(301)]) {
    expect(() => parseBackup({ ...exported, finalMemory })).toThrow(/memory/);
  }
  expect(loadRecords().finalMemory).toBe(keepsake.finalMemory);
});
