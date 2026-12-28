import { describe, expect, it } from "vite-plus/test";
import { challenge } from "../data/hikes";
import type { AdventureRecord } from "../types";
import { challengeDate, seasonStatus } from "./season";

const records = challenge.hikes
  .filter((hike) => !hike.optional)
  .map<AdventureRecord>((hike, index) => ({
    hikeId: hike.id,
    completed: true,
    completedDate: index === 0 ? "2026-11-29" : "2027-01-01",
    actualDistanceMiles: 2,
    weather: [],
    discoveries: [],
    passportStampCollected: index === 0,
    juniorRangerBadgeEarned: false,
    completedEntireHike: true,
    createdAt: "2027-01-08T23:00:00Z",
    updatedAt: "2027-01-08T23:00:00Z",
  }));

describe("winter challenge calendar", () => {
  it.each([
    ["2026-11-28", "before", 1, 0],
    ["2026-11-29", "open", 0, 34],
    ["2026-12-01", "open", 0, 32],
    ["2026-12-31", "open", 0, 2],
    ["2027-01-01", "final", 0, 1],
    ["2027-01-02", "after", 0, 0],
  ])("reports %s as %s", (day, phase, daysUntil, daysRemaining) => {
    expect(seasonStatus(challenge, [], day)).toMatchObject({ phase, daysUntil, daysRemaining });
  });

  it("uses the Eastern calendar across UTC midnight and New Year’s", () => {
    expect(challengeDate(challenge.timeZone, new Date("2026-11-26T04:59:59Z"))).toBe("2026-11-25");
    expect(challengeDate(challenge.timeZone, new Date("2026-11-26T05:00:00Z"))).toBe("2026-11-26");
    expect(challengeDate(challenge.timeZone, new Date("2027-01-01T04:59:59Z"))).toBe("2026-12-31");
    expect(challengeDate(challenge.timeZone, new Date("2027-01-01T05:00:00Z"))).toBe("2027-01-01");
  });

  it("works across calendar years and accepts the dates and goal of another edition", () => {
    const future = {
      ...challenge,
      year: 2027,
      startDate: "2027-12-30",
      endDate: "2028-01-02",
      goal: 2,
    };
    expect(seasonStatus(future, [], "2027-12-31")).toMatchObject({
      phase: "open",
      daysRemaining: 3,
    });
  });

  it("awards retrospective on-time hikes using the most recent hike date", () => {
    expect(seasonStatus(challenge, records, "2027-01-08")).toMatchObject({
      phase: "master",
      master: { date: "2027-01-01", stats: { adventures: 6, miles: 12, stamps: 1 } },
    });
  });

  it("preserves Blue Blazes' completed route miles when no actual distance was journaled", () => {
    const first = { ...records[0], actualDistanceMiles: undefined };
    const second = { ...records[1], actualDistanceMiles: 0 };
    const { stats, remainingMiles } = seasonStatus(challenge, [first, second], "2026-12-31");
    expect(stats.miles).toBe(challenge.hikes[0].completedDistanceMiles);
    expect(stats.plannedMiles).toBe(stats.miles);
    expect(stats.actualMiles).toBe(0);
    expect(remainingMiles).toBe(
      challenge.hikes
        .filter((hike) => !hike.optional)
        .slice(2)
        .reduce((sum, hike) => sum + hike.distanceMiles, 0),
    );
  });

  it("keeps the bonus adventure separate from required challenge progress", () => {
    const bonus = challenge.hikes.find((hike) => hike.optional)!;
    const bonusRecord: AdventureRecord = {
      hikeId: bonus.id,
      completed: true,
      completedDate: "2026-12-27",
      actualDistanceMiles: 2,
      weather: [],
      discoveries: [],
      passportStampCollected: false,
      completedEntireHike: true,
      createdAt: "2026-12-27T18:00:00Z",
      updatedAt: "2026-12-27T18:00:00Z",
    };
    const onlyBonus = seasonStatus(challenge, [bonusRecord], "2026-12-31");
    expect(onlyBonus.stats).toMatchObject({ adventures: 0, bonusAdventures: 1, miles: 2 });
    expect(onlyBonus.remainingMiles).toBe(challenge.targetMiles);
    expect(onlyBonus.master).toBeUndefined();
    const allRequired = records.map((record) => ({ ...record, completedDate: "2026-12-20" }));
    const complete = seasonStatus(challenge, [...allRequired, bonusRecord], "2026-12-31");
    expect(complete.master?.stats).toMatchObject({ adventures: 6, bonusAdventures: 1 });
  });

  it.each(["2026-11-28", "2027-01-02", "2026-11-31", undefined])(
    "keeps the individual patches when one date is %s and withholds the master",
    (date) => {
      const changed = [{ ...records[0], completedDate: date }, ...records.slice(1)];
      const summary = seasonStatus(challenge, changed, "2027-01-08");
      expect(summary.master).toBeUndefined();
      expect(summary.stats.adventures).toBe(6);
    },
  );

  it("requires distinct hikes and dates that have already occurred", () => {
    expect(
      seasonStatus(challenge, [records[0], ...records.slice(0, 5)], "2027-01-08").master,
    ).toBeUndefined();
    expect(seasonStatus(challenge, records, "2026-12-30").master).toBeUndefined();
  });
});

it("counts January 1 in Eastern time but never substitutes either optional hike", () => {
  const bonus = [4, 7].map((hikeId) => ({ ...records[0], hikeId }));
  const partial = [...records.slice(0, 5), ...bonus];
  const status = seasonStatus(challenge, partial, "2027-01-02");
  expect(status.stats).toMatchObject({ adventures: 5, bonusAdventures: 2 });
  expect(status.remainingMiles).toBe(2);
  expect(status.master).toBeUndefined();
  const full = [...records, ...bonus];
  expect(seasonStatus(challenge, full, "2026-12-31").master).toBeUndefined();
  expect(seasonStatus(challenge, full, "2027-01-01").master?.date).toBe("2027-01-01");
  expect(
    seasonStatus(
      challenge,
      [...partial, { ...records[5], completedDate: "2027-01-02" }],
      "2027-01-02",
    ).master,
  ).toBeUndefined();
});
