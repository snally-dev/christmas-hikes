import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vite-plus/test";
import { challenge, hikes } from "./hikes";
import snapshot from "../../public/data/hikes.json";
import edition from "./2026.json";

it("publishes the required six and both bonus hikes with stable unique identities", () => {
  expect(challenge.goal).toBe(6);
  expect(hikes.filter((h) => !h.optional).map((h) => h.id)).toEqual([3, 2, 5, 6, 8, 9]);
  expect(hikes.slice(5).map((h) => [h.id, h.slug, h.scheduleNumber, !!h.optional])).toEqual([
    [9, "south-mountain", 6, false],
    [4, "burnside-bridge", 7, true],
    [7, "cunningham-falls", 8, true],
  ]);
  expect(new Set(hikes.map((h) => h.id)).size).toBe(hikes.length);
  expect(new Set(hikes.map((h) => h.slug)).size).toBe(hikes.length);
  for (const data of [edition, challenge, snapshot]) {
    expect(data).toMatchObject({
      targetMiles: 9.1,
      targetElevationGainFeet: 316,
      targetElevationGainKnownHikes: 3,
    });
  }
  expect(snapshot.hikes).toEqual(
    hikes.map((h) => ({
      ...h,
      badge: {
        ...h.badge,
        unlockedImage: "badges/" + h.badge.unlockedImage,
        lockedImage: "badges/" + h.badge.lockedImage,
      },
    })),
  );
});

it("keeps the guided route unpublished and the outings flexible", () => {
  const south = hikes[5];
  expect(south).toMatchObject({
    distanceEstimated: true,
    distanceMiles: 2,
    routeGeometryVerified: false,
  });
  for (const key of [
    "routeType",
    "returnsToStart",
    "durationMinutes",
    "elevationGainFeet",
    "allTrails",
  ])
    expect(south).not.toHaveProperty(key);
  expect(hikes[4].itinerary?.join(" ")).not.toMatch(/\d+:\d+|lunch|finish/i);
  expect(hikes[7].missions?.join(" ")).not.toMatch(/sticker|first day/i);
});

it("ships every local badge and illustrated map with a fallback", () => {
  const paths = [challenge.completionBadge, ...hikes.map((h) => h.badge)].flatMap((b) => [
    "badges/" + b.lockedImage,
    "badges/" + b.unlockedImage,
  ]);
  paths.push("badges/01-weverton-cliffs.webp");
  for (const h of hikes) {
    paths.push(h.trailMap!.image, h.trailMap!.fallbackImage);
    if (h.story?.photo) paths.push(h.story.photo.image);
    if (h.optional) {
      const map = readFileSync("public/" + h.trailMap!.image, "utf8");
      expect(map).toContain("FIELD MAP  /  0" + h.scheduleNumber);
      expect(map).not.toMatch(/First Day|Open House/i);
    }
  }
  for (const path of paths) expect(existsSync("public/" + path), path).toBe(true);
});
