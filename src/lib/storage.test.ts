import { challenge } from "../data/hikes";
import { beforeEach, describe, expect, it } from "vite-plus/test";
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

  it("drops the retired sixth hike while preserving other saved progress", () => {
    const preserved = [2, 3, 4, 5, 6].map((hikeId) => ({ ...record, hikeId }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        challengeYear: 2026,
        records: [...preserved, { ...record, hikeId: 1 }],
      }),
    );
    expect(loadRecords().records).toEqual(preserved);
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
