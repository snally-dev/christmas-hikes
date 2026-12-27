import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import App from "./App";
import { AllTrailsMap } from "./components/AllTrailsMap";
import { RecordsProvider } from "./context/RecordsContext";
import { challenge, hikes } from "./data/hikes";
import { loadRecords, saveRecords, STORAGE_KEY } from "./lib/storage";
import { legacyMissionChecksFor, missionChecksFor, MISSION_PROGRESS_VERSION } from "./lib/missions";

let scrollToSpy: ReturnType<typeof vi.spyOn>;

const renderApp = () =>
  render(
    <RecordsProvider>
      <App />
    </RecordsProvider>,
  );

beforeEach(() => {
  localStorage.clear();
  window.location.hash = "#adventures";
  scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  scrollToSpy.mockRestore();
});

describe("challenge flow", () => {
  it("renders every supplied adventure in dataset order", () => {
    expect(hikes.map((hike) => hike.id)).toEqual([3, 2, 5, 6, 8, 7, 4]);
    expect(hikes.map((hike) => hike.scheduleNumber)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(hikes.map((hike) => hike.trailTags)).toEqual([
      ["Blue Blazes Whiskey Still Trail"],
      ["Brooks Hill Loop"],
      ["Williamsport Canal Walking Tour"],
      ["Virginius Island Trail", "Lower Town"],
      ["Iron Trail", "African American Cemetery Interpretive Trail", "Historic village"],
      ["Lower Trail · First Day Hike"],
      ["Snavely Ford Trail · Burnside Bridge walk"],
    ]);
    expect(hikes.every((hike) => hike.story?.sources.length)).toBe(true);
    expect(hikes.map((hike) => hike.trailMap?.image)).toEqual([
      "maps/blue-blazes-map.svg",
      "maps/monocacy-map.svg",
      "maps/williamsport-map.svg",
      "maps/harpers-ferry-map.svg",
      "maps/catoctin-furnace-map.svg",
      "maps/cunningham-falls-map.svg",
      "maps/antietam-map.svg",
    ]);
    renderApp();
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual(hikes.map((hike) => hike.name));
    expect(screen.getByLabelText("0 of 6 required hikes completed")).toBeInTheDocument();
    expect(screen.queryByText("Ready to explore")).toBeNull();
    for (const hike of hikes) {
      const heading = screen.getByRole("heading", { name: hike.name });
      const card = heading.closest("a");
      expect(card).toHaveTextContent(`${hike.distanceMiles.toFixed(1)} mi`);
      expect(card?.querySelector(".trail-tags")).toBeNull();
      expect(card?.querySelector(".difficulty-badge")).toBeNull();
    }
  });

  it("opens the schematic trail map accessibly and restores the page on close", async () => {
    window.location.hash = "#adventure/harpers-ferry";
    renderApp();
    const preview = await screen.findByRole("button", {
      name: "Enlarge illustrated map for Harpers Ferry · Virginius Island & Lower Town",
    });

    fireEvent.click(preview);
    const dialog = screen.getByRole("dialog", {
      name: "Harpers Ferry · Virginius Island & Lower Town",
    });
    expect(document.body.style.overflow).toBe("hidden");
    expect(
      within(dialog).getByRole("img", {
        name: /closed Hamilton Street bridge.*Lower Town sightseeing/i,
      }),
    ).toBeVisible();
    expect(within(dialog).getByText(/check current park alerts/)).toBeVisible();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(preview).toHaveFocus();

    fireEvent.click(preview);
    fireEvent.click(screen.getByRole("dialog").parentElement!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("keeps completed Blue Blazes and Monocacy badges tied to their original ids", () => {
    const now = new Date().toISOString();
    saveRecords(
      [2, 3].map((hikeId) => ({
        hikeId,
        completed: true,
        completedDate: hikeId === 2 ? "2026-12-06" : "2026-11-29",
        actualDistanceMiles: hikeId === 2 ? 2.4 : 2.7,
        weather: [],
        discoveries: [],
        passportStampCollected: true,
        completedEntireHike: true,
        createdAt: now,
        updatedAt: now,
      })),
    );
    window.location.hash = "#collection";
    renderApp();

    expect(screen.getByText("Moonshine Detective")).toBeVisible();
    expect(screen.getByText("Monocacy Defender")).toBeVisible();
    expect(screen.getByText("Earned November 29, 2026")).toBeVisible();
    expect(screen.getByText("Earned December 6, 2026")).toBeVisible();
  });

  it("keeps calendar schedule dates and times off the public hike detail", async () => {
    const harpers = hikes.find((hike) => hike.id === 6)!;
    expect(harpers.allTrails?.url).toBe(
      "https://www.alltrails.com/trail/us/west-virginia/virginius-island-trail",
    );
    expect(harpers.allTrails?.id).toBe(10260814);
    expect(harpers.trailUrl).toBe(
      "https://www.nps.gov/hafe/planyourvisit/virginius-island-trail.htm",
    );
    expect(harpers.distanceMiles).toBe(1);
    expect(harpers.missions).toEqual([
      "Find the ruins of a historic mill and imagine what it looked like when operating.",
      "Find a historic water channel or millrace and explain how flowing water could power machinery.",
      "Locate John Brown’s Fort and the marker identifying its original location.",
      "At The Point, find where the Potomac and Shenandoah rivers come together.",
      "Visit the Lower Town Bookshop and collect a passport stamp.",
    ]);
    expect(harpers.missionNote).toContain("follow posted closures");
    window.location.hash = `#adventure/${harpers.slug}`;
    renderApp();

    expect(
      await screen.findByRole("heading", { name: "Harpers Ferry · Virginius Island & Lower Town" }),
    ).toBeVisible();
    expect(screen.queryByText("Wednesday, December 23, 2026")).toBeNull();
    expect(screen.queryByText("9:00 AM–noon")).toBeNull();
    expect(screen.queryByText(/0 of 5 complete/)).toBeNull();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === harpers.allTrails!.url),
    ).toBe(true);
    const missionSection = screen
      .getByRole("heading", { name: "Trail missions" })
      .closest("section")!;
    expect(
      within(missionSection)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(
      harpers.missions!.map((mission, index) => `${harpers.missionTitles![index]}: ${mission}`),
    );
    expect(screen.getAllByText(/bridge closest to the Lower Town shuttle stop/)).toHaveLength(2);
    expect(screen.getByRole("link", { name: /NPS.*up to 2 miles/ })).toHaveAttribute(
      "href",
      harpers.trailUrl,
    );
  });

  it("labels the Cunningham Falls route guide as Maryland DNR", async () => {
    window.location.hash = "#adventure/cunningham-falls";
    renderApp();
    const routeGuide = await screen.findByRole("link", {
      name: /^Maryland DNR/,
    });
    expect(routeGuide).toHaveAttribute(
      "href",
      "https://dnr.maryland.gov/publiclands/Pages/western/CunninghamFalls/Hiking-CunninghamFalls.aspx",
    );
  });

  it("keeps each calendar hike paired with its route link and location", () => {
    const byId = (id: number) => hikes.find((hike) => hike.id === id)!;
    expect(
      hikes.map(({ id, routeSources }) => [
        id,
        routeSources?.nps.url,
        routeSources?.allTrails?.url,
      ]),
    ).toEqual([
      [
        3,
        "https://www.nps.gov/cato/planyourvisit/east-hiking-trails.htm",
        "https://www.alltrails.com/trail/us/maryland/blue-blazes-whiskey-still-trail",
      ],
      [
        2,
        "https://www.nps.gov/thingstodo/hikes-at-the-worthington-farm.htm",
        "https://www.alltrails.com/trail/us/maryland/brooks-hill-loop-trail",
      ],
      [
        5,
        "https://home.nps.gov/choh/learn/historyculture/williamsport-canal-walking-tour.htm",
        undefined,
      ],
      [
        6,
        "https://www.nps.gov/hafe/planyourvisit/virginius-island-trail.htm",
        "https://www.alltrails.com/trail/us/west-virginia/virginius-island-trail",
      ],
      [
        8,
        "https://dnr.maryland.gov/publiclands/pages/western/cunninghamfalls/hiking-cunninghamfalls.aspx",
        undefined,
      ],
      [
        7,
        "https://dnr.maryland.gov/publiclands/Pages/western/CunninghamFalls/Hiking-CunninghamFalls.aspx",
        "https://www.alltrails.com/trail/us/maryland/cunningham-falls-via-lower-trail",
      ],
      [
        4,
        "https://www.nps.gov/anti/planyourvisit/snavely-ford-trail.htm",
        "https://www.alltrails.com/trail/us/maryland/snavely-s-ford-trail-and-burnside-bridge-loop",
      ],
    ]);
    expect(byId(3).allTrails).toMatchObject({ id: 10831659, rating: 4.6 });
    expect(byId(2).allTrails?.url).toBe(
      "https://www.alltrails.com/trail/us/maryland/brooks-hill-loop-trail",
    );
    expect(byId(5).allTrails).toBeUndefined();
    expect(byId(4).allTrails?.url).toBe(
      "https://www.alltrails.com/trail/us/maryland/snavely-s-ford-trail-and-burnside-bridge-loop",
    );
    expect(byId(4).allTrails?.label).toBe(
      "Snavely Ford and Burnside Bridge · 2.0 mi · 4.7/5 (AllTrails)",
    );
    expect(byId(7)).toMatchObject({
      slug: "cunningham-falls",
      distanceMiles: 1.2,
      elevationGainFeet: 164,
      difficulty: "easy",
      routeType: "out_and_back",
    });
    expect(byId(7).allTrails?.url).toBe(
      "https://www.alltrails.com/trail/us/maryland/cunningham-falls-via-lower-trail",
    );
    expect(byId(7).allTrails).toMatchObject({ id: 11505899, rating: 4.6 });
    expect(byId(7)).not.toHaveProperty("eventDate");
    expect(byId(7)).not.toHaveProperty("eventTime");
    expect(byId(7).routeNotes).not.toContain("Planned itinerary");
    expect(challenge.targetMiles).toBe(8.3);
    expect(challenge.targetElevationGainFeet).toBe(480);
    expect(challenge.targetElevationGainKnownHikes).toBe(4);
    expect(byId(6)).toMatchObject({
      trailUrl: "https://www.nps.gov/hafe/planyourvisit/virginius-island-trail.htm",
      trailhead: { coordinates: { latitude: 39.316667, longitude: -77.756389 } },
      distanceMiles: 1,
      distanceLabel: "1.0 mi loop (AllTrails)",
      elevationGainFeet: 19,
      routeType: "loop",
      allTrailsTimeLabel: "18 min avg",
      durationLabel: "30–60 min hiking, plus time to explore Lower Town",
    });
    expect(byId(3)).toMatchObject({
      distanceMiles: 0.6,
      completedDistanceMiles: 2.43,
      elevationGainFeet: 55,
      difficulty: "easy",
      routeType: "out_and_back",
      allTrailsTimeLabel: "14 min avg",
      statsNote: expect.stringContaining("Actual saved journal mileage"),
    });
    expect(byId(2)).toMatchObject({
      difficulty: "easy",
      distanceMiles: 2,
      distanceLabel: "2.0 miles (AllTrails; NPS lists 1.9)",
      elevationGainFeet: 242,
      statsSource: "alltrails",
      allTrailsTimeLabel: "49 min avg",
    });
    expect(byId(5)).toMatchObject({
      distanceMiles: 1.5,
      distanceLabel: "1.5 mi round trip (NPS)",
      elevationGainLabel: "Not published",
      statsSource: "nps",
      durationLabel: "90–120 min walking and exploring",
    });
    expect(byId(4)).toMatchObject({
      distanceMiles: 2,
      elevationGainFeet: 137,
      routeType: "loop",
      durationLabel: "2 hr 5 min",
      statsSource: "alltrails",
    });
    expect(byId(5).trailUrl).toBe(
      "https://home.nps.gov/choh/learn/historyculture/williamsport-canal-walking-tour.htm",
    );
    expect(byId(4).trailUrl).toBe("https://www.nps.gov/anti/planyourvisit/snavely-ford-trail.htm");
  });

  it("renders trail tags, landmark stories, expandable history, and five ordered missions", async () => {
    expect(
      hikes.filter((hike) => !hike.optional).reduce((sum, hike) => sum + hike.distanceMiles, 0),
    ).toBeCloseTo(8.3, 5);
    expect(challenge.targetElevationGainFeet).toBe(480);
    expect(hikes.map((hike) => hike.missions?.length)).toEqual([5, 5, 5, 5, 5, 5, 5]);
    for (const hike of hikes) {
      if (hike.id === 6 || hike.id === 7) {
        expect(hike.badge.unlockedImage).toBe(`${hike.slug}-color.webp`);
        expect(hike.badge.lockedImage).toBe(`${hike.slug}-grayscale.webp`);
      } else {
        expect(hike.badge.unlockedImage).toBe(`${hike.slug}.webp`);
        expect(hike.badge.lockedImage).toBe(`${hike.slug}-locked.webp`);
      }
    }

    for (const hike of hikes) {
      window.location.hash = `#adventure/${hike.slug}`;
      renderApp();
      expect(await screen.findByRole("heading", { name: hike.story!.title })).toBeVisible();
      expect(document.querySelector(".trail-youre-on")).toHaveTextContent(hike.trailName!);
      for (const tag of hike.trailTags ?? []) {
        expect(within(document.querySelector(".detail-trail-tags")!).getByText(tag)).toBeVisible();
      }
      const story = screen.getByRole("article", { name: "Trail story" });
      expect(story).toHaveTextContent(hike.story!.text);
      expect(story).toHaveTextContent(`Find it: ${hike.story!.findIt}`);
      const history = screen.getByText("More history").closest("details")!;
      expect(history).not.toHaveAttribute("open");
      fireEvent.click(screen.getByText("More history"));
      expect(history).toHaveTextContent(`One more thing: ${hike.story!.oneMoreThing}`);
      for (const source of [...hike.story!.sources, ...hike.story!.moreHistorySources]) {
        if (
          source.url === hike.routeSources?.nps.url ||
          source.url === hike.routeSources?.allTrails?.url ||
          source.url === hike.trailUrl
        )
          continue;
        const sourceLink = screen
          .getAllByRole("link")
          .find((link) => link.getAttribute("href") === source.url);
        expect(sourceLink).toBeDefined();
      }
      const missionList = screen
        .getByRole("heading", { name: "Trail missions" })
        .closest("section")!;
      expect(within(missionList).getAllByRole("listitem")).toHaveLength(5);
      cleanup();
    }
  });

  it("maps saved mission checks to matching objectives while keeping records on their original hikes", () => {
    const harpers = hikes.find((hike) => hike.id === 6)!;
    const oldChecks = [true, true, false, true, false];
    const saved = {
      hikeId: 6,
      completed: true,
      completedDate: "2026-12-23",
      actualDistanceMiles: 2.6,
      weather: [],
      discoveries: [],
      passportStampCollected: false,
      completedEntireHike: true,
      missionsCompleted: oldChecks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    expect(missionChecksFor(harpers, saved)).toEqual([false, true, false, false, false]);
    expect(
      missionChecksFor(
        hikes.find((hike) => hike.id === 3)!,
        {
          ...saved,
          hikeId: 3,
          missionsCompleted: [true, true, false, true, true],
        },
      ),
    ).toEqual([true, true, false, true, true]);
    expect(missionChecksFor(harpers, { ...saved, missionProgressVersion: 2 })).toEqual([
      false,
      true,
      false,
      false,
      false,
    ]);
    expect(
      missionChecksFor(harpers, {
        ...saved,
        missionProgressVersion: 2,
        missionsCompleted: [true, true],
      }),
    ).toEqual([false, true, false, false, false]);
    expect(legacyMissionChecksFor(saved)).toEqual({ version: 1, completed: oldChecks });
    expect(
      missionChecksFor(harpers, { ...saved, missionProgressVersion: MISSION_PROGRESS_VERSION }),
    ).toEqual(oldChecks);
    const williamsport = hikes.find((hike) => hike.id === 5)!;
    expect(
      missionChecksFor(williamsport, {
        ...saved,
        hikeId: 5,
        missionProgressVersion: 2,
        missionsCompleted: [true, true, false, true, false],
      }),
    ).toEqual([true, false, true, false, true]);

    const priorVersion3Checks = [true, true, true, true, true];
    expect(
      missionChecksFor(
        hikes.find((hike) => hike.id === 2)!,
        {
          ...saved,
          hikeId: 2,
          missionProgressVersion: 3,
          missionsCompleted: priorVersion3Checks,
        },
      ),
    ).toEqual([true, false, true, false, true]);
    expect(
      missionChecksFor(
        hikes.find((hike) => hike.id === 2)!,
        {
          ...saved,
          hikeId: 2,
          missionProgressVersion: 3,
          missionsCompleted: [false, true, false, false, false],
        },
      ),
    ).toEqual([false, false, true, false, false]);
    expect(
      missionChecksFor(harpers, {
        ...saved,
        missionProgressVersion: 3,
        missionsCompleted: priorVersion3Checks,
      }),
    ).toEqual([true, true, false, false, true]);
    expect(
      missionChecksFor(
        hikes.find((hike) => hike.id === 4)!,
        {
          ...saved,
          hikeId: 4,
          missionProgressVersion: 3,
          missionsCompleted: priorVersion3Checks,
        },
      ),
    ).toEqual([true, true, true, true, false]);
  });

  it("earns the correct badge and preserves it across a remount", async () => {
    window.location.hash = "#record/cunningham-falls";
    const first = renderApp();
    const cunninghamFalls = hikes.find((hike) => hike.id === 7)!;
    const mission = screen.getByRole("checkbox", {
      name: `Trail mission · ${cunninghamFalls.missions![0]}`,
    });
    expect(screen.queryByText(/junior ranger/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: /i collected a passport stamp/i }),
    ).not.toBeChecked();
    fireEvent.click(mission);
    const secondMission = screen.getByRole("checkbox", {
      name: `Trail mission · ${cunninghamFalls.missions![1]}`,
    });
    expect(secondMission).not.toBeChecked();
    fireEvent.click(secondMission);
    expect(screen.queryByRole("checkbox", { name: /squirrel/i })).toBeNull();
    fireEvent.change(screen.getByRole("spinbutton", { name: /actual distance/i }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Earn My Badge" }));

    await waitFor(() => expect(screen.getByText("You earned a badge!")).toBeInTheDocument());
    const close = screen.getByRole("button", { name: "Close celebration" });
    const finish = screen.getByRole("button", { name: "Add it to my collection" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(finish).toHaveFocus();
    fireEvent.keyDown(finish, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveFocus();
    const records = loadRecords().records;
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      hikeId: 7,
      completed: true,
      actualDistanceMiles: 2,
      missionCompleted: true,
      secondMissionCompleted: true,
      spottedFourSquirrels: false,
      passportStampCollected: false,
    });

    first.unmount();
    window.location.hash = "#adventures";
    renderApp();
    expect(screen.getByAltText("Cunningham Falls – First Day Hike badge")).toBeInTheDocument();
    expect(screen.getByLabelText("1 of 6 required hikes completed")).toBeInTheDocument();
    expect(screen.getByText("2.00")).toBeInTheDocument();
  });

  it("resets scroll position after primary navigation", async () => {
    renderApp();
    scrollToSpy.mockClear();

    fireEvent.click(screen.getByRole("link", { name: "Collection" }));

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Badge Collection" })).toBeVisible(),
    );
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
  });

  it("focuses, traps and dismisses the earned badge dialog", async () => {
    const now = new Date().toISOString();
    saveRecords([
      {
        hikeId: 7,
        completed: true,
        completedDate: "2026-12-01",
        actualDistanceMiles: 2,
        weather: [],
        discoveries: [],
        passportStampCollected: false,
        juniorRangerBadgeEarned: false,
        completedEntireHike: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    window.location.hash = "#collection";
    renderApp();

    const badge = screen.getByRole("button", { name: /Cunningham Falls – First Day Hike/i });
    fireEvent.click(badge);
    const close = await screen.findByRole("button", { name: "Close badge details" });
    expect(close).toHaveFocus();

    const openAdventure = screen.getByRole("link", { name: "Open adventure" });
    openAdventure.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(badge).toHaveFocus();
  });
});

it("refreshes the season heading without displaying the season dates", () => {
  vi.setSystemTime(new Date("2026-11-29T04:59:59Z"));
  try {
    renderApp();
    expect(
      screen.getByRole("heading", { name: "Your winter adventure begins soon!" }),
    ).toBeVisible();
    expect(screen.queryByText(/until Thanksgiving/)).toBeNull();
    vi.setSystemTime(new Date("2026-11-29T05:00:00Z"));
    fireEvent(window, new Event("pageshow"));
    expect(screen.getByRole("heading", { name: "Your winter adventure awaits!" })).toBeVisible();
    expect(screen.queryByText("2026-11-29")).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

it("opens the printable certificate for six on-time hikes recorded after the season", async () => {
  vi.setSystemTime(new Date("2027-01-08T12:00:00Z"));
  try {
    const timestamp = new Date().toISOString();
    saveRecords(
      hikes.map(({ id }) => ({
        hikeId: id,
        completed: true,
        completedDate: id === 6 ? "2026-12-31" : "2026-12-12",
        actualDistanceMiles: 2,
        weather: [],
        discoveries: [],
        passportStampCollected: false,
        juniorRangerBadgeEarned: false,
        completedEntireHike: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      })),
    );
    renderApp();
    expect(screen.getByRole("heading", { name: "Christmas Trail Master!" })).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "View your certificate" }));
    expect(
      await screen.findByRole("heading", { name: "Certificate of Achievement" }),
    ).toBeVisible();
    expect(screen.getByText("December 31, 2026")).toBeVisible();
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: "Print certificate" }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  } finally {
    vi.useRealTimers();
  }
});

it("validates a journal file and waits for confirmation before restoring", async () => {
  window.location.hash = "#settings";
  const timestamp = "2026-12-12T15:00:00Z";
  const journal = [
    {
      hikeId: 3,
      completed: true,
      completedDate: "2026-12-12",
      weather: [],
      discoveries: [],
      passportStampCollected: false,
      juniorRangerBadgeEarned: false,
      completedEntireHike: true,
      missionCompleted: true,
      notes: "A white trail blaze!",
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  ];
  renderApp();
  const file = new File([""], "journal.json", { type: "application/json" });
  Object.defineProperty(file, "text", {
    value: async () => JSON.stringify({ schemaVersion: 1, challengeYear: 2026, records: journal }),
  });
  fireEvent.change(screen.getByLabelText("Backup JSON file"), { target: { files: [file] } });
  const restore = await screen.findByRole("button", { name: "Restore backup" });
  expect(loadRecords().records).toHaveLength(0);
  fireEvent.click(restore);
  expect(loadRecords().records).toEqual(journal);
});

it.each(hikes)("links $name to directions and its planned trail guide", (hike) => {
  window.location.hash = `#adventure/${hike.slug}`;
  renderApp();

  const directions = screen.getByRole<HTMLAnchorElement>("link", {
    name: "Drive to parking",
  });
  const destination = new URL(directions.href);
  const { latitude, longitude } = hike.trailhead.coordinates;
  const expectedDestination = hike.drivingDestination ?? `${latitude},${longitude}`;
  expect(destination.origin).toBe("https://maps.apple.com");
  expect(destination.pathname).toBe("/directions");
  expect(destination.searchParams.get("destination")).toBe(expectedDestination);
  expect(destination.searchParams.get("mode")).toBe("driving");
  expect(destination.searchParams.get("source")).toBeNull();
  expect([...destination.searchParams.keys()].sort()).toEqual(["destination", "mode"]);
  expect(screen.getAllByRole("link", { name: "Drive to parking" })).toHaveLength(1);
  expect(screen.getByText(hike.arrivalNote!)).toBeVisible();
  expect(
    screen.getByText(
      (_, element) => element?.tagName === "P" && !!element.textContent?.includes(hike.feeNote!),
    ),
  ).toBeVisible();
  if (hike.feeUrl) {
    expect(screen.getByRole("link", { name: "Current fee details" })).toHaveAttribute(
      "href",
      hike.feeUrl,
    );
  } else {
    expect(screen.queryByRole("link", { name: "Current fee details" })).toBeNull();
  }
  expect(screen.getByRole("navigation", { name: "Route information links" })).toBeVisible();
  if (hike.secondaryWayfindingLink) {
    expect(screen.getByRole("link", { name: "Visitor center details" })).toHaveAttribute(
      "href",
      hike.secondaryWayfindingLink.url,
    );
  }
  if (hike.alternateParking) {
    const alternateDirections = new URL(
      screen.getByRole("link", { name: "Drive to this parking lot" }).getAttribute("href")!,
    );
    expect(alternateDirections.searchParams.get("destination")).toBe(
      hike.alternateParking.destination,
    );
    expect(alternateDirections.searchParams.get("mode")).toBe("driving");
    expect(alternateDirections.searchParams.get("source")).toBeNull();
  }
  expect(screen.getByText(hike.difficulty, { selector: ".difficulty-badge" })).toHaveClass(
    `difficulty-badge--${hike.difficulty}`,
  );
  expect(
    screen.getByText(hike.distanceLabel ?? `${hike.distanceMiles.toFixed(2)} miles`),
  ).toBeVisible();
  const officialSourceLabel = hike.routeSources!.nps.label ?? "NPS";
  const officialSource = screen.queryByRole("link", {
    name: new RegExp(`^${officialSourceLabel}`),
  });
  expect(officialSource).toHaveAttribute("href", hike.routeSources!.nps.url);
  expect(officialSource).toHaveTextContent(hike.routeSources!.nps.description);
  const allTrailsSources = screen.queryAllByRole("link", { name: /^AllTrails/ });
  if (hike.routeSources?.allTrails) {
    expect(allTrailsSources).toHaveLength(1);
    expect(allTrailsSources[0]).toHaveAttribute("href", hike.routeSources.allTrails.url);
    expect(allTrailsSources[0]).toHaveTextContent(hike.routeSources.allTrails.description);
  } else {
    expect(allTrailsSources).toHaveLength(0);
  }
  for (const url of [hike.routeSources!.nps.url, hike.routeSources?.allTrails?.url].filter(
    (value): value is string => Boolean(value),
  )) {
    const matches = screen.getAllByRole("link").filter((link) => link.getAttribute("href") === url);
    expect(matches, `${hike.name} should render one link for ${url}`).toHaveLength(1);
  }
  for (const resource of hike.resources ?? []) {
    const isLinkedElsewhere = [
      hike.trailUrl,
      hike.routeSources?.nps.url,
      ...(hike.story?.sources.map((source) => source.url) ?? []),
    ].includes(resource.url);
    if (!isLinkedElsewhere) {
      expect(
        screen.getAllByRole("link").some((link) => link.getAttribute("href") === resource.url),
      ).toBe(true);
    }
  }

  if (
    hike.allTrails &&
    hike.routeSources?.allTrails &&
    hike.allTrails.url !== hike.routeSources.allTrails.url
  ) {
    const link = screen.getByRole("link", { name: hike.allTrails.label ?? "Open in AllTrails" });
    expect(link).toHaveAttribute("href", hike.allTrails.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  } else if (!hike.allTrails) {
    expect(screen.queryByRole("link", { name: "Open in AllTrails" })).toBeNull();
  }
  if (hike.routeGeometryVerified === false) {
    expect(
      screen.getByRole("heading", { name: "Route maps and official park guide" }),
    ).toBeVisible();
  } else if (hike.allTrails) {
    expect(
      screen.getByText("Open the published AllTrails route for its map and navigation details."),
    ).toBeVisible();
  } else {
    expect(
      screen.getByText("Use the official park route guide for trail access and navigation."),
    ).toBeVisible();
  }
});

it("loads an official AllTrails widget only on request", () => {
  const hike = hikes.find((item) => item.allTrails)!;
  const embedUrl = "https://www.alltrails.com/widget/trail/example";
  render(<AllTrailsMap hike={{ ...hike, allTrails: { url: hike.allTrails!.url, embedUrl } }} />);
  const title = `AllTrails map of ${hike.name}`;
  expect(screen.queryByTitle(title)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Load AllTrails map" }));
  expect(screen.getByTitle(title)).toHaveAttribute("src", embedUrl);
  expect(screen.getByTitle(title)).toHaveAttribute("referrerpolicy", "no-referrer");
  fireEvent.click(screen.getByRole("button", { name: "Hide AllTrails map" }));
  expect(screen.queryByTitle(title)).toBeNull();
});

it("keeps an ordinary route URL out of the embed frame", () => {
  const hike = hikes.find((item) => item.allTrails)!;
  const routeUrl = hike.allTrails!.url;
  render(<AllTrailsMap hike={{ ...hike, allTrails: { url: routeUrl, embedUrl: routeUrl } }} />);
  expect(screen.queryByRole("button", { name: "Load AllTrails map" })).toBeNull();
  expect(
    screen.getByText("Open the published AllTrails route for its map and navigation details."),
  ).toBeVisible();
});

it("lists five missions for each hike while keeping legacy checks aligned", async () => {
  renderApp();
  fireEvent.click(screen.getByRole("link", { name: "Trail missions" }));

  expect(await screen.findByRole("heading", { name: "Trail missions" })).toBeVisible();
  expect(screen.queryByText(/squirrel/i)).toBeNull();
  expect(screen.getByText(hikes.find((hike) => hike.id === 6)!.missionNote!)).toBeVisible();
  for (const hike of hikes) {
    expect(screen.getByRole("heading", { name: hike.name })).toBeVisible();
    expect(hike.missions).toHaveLength(5);
    expect(hike.mission).toBe(hike.missions![0]);
    expect(hike.secondMission).toBe(hike.missions![1]);
    for (const mission of hike.missions!) expect(screen.getByText(mission)).toBeVisible();
  }
  expect(hikes.find((hike) => hike.id === 3)?.missions).toEqual([
    "Find the old still.",
    "Spot the creek beside the trail.",
    "Read an interpretive sign about whiskey-making history.",
    "Find the wooden footbridge by the trailhead.",
    "Follow the orange blazes on the Park Headquarters leg, then retrace your route.",
  ]);
  expect(hikes.find((hike) => hike.id === 2)?.missions).toEqual([
    "Find Worthington House. Which window level would Glenn have watched from?",
    "Look for the row of Osage orange trees that once served as a living fence.",
    "Find a blue blaze and follow it from field into woods.",
    "Cross a wooden footbridge and look for the stream below.",
    "From Brooks Hill, look toward Thomas Farm. Can you spot its buildings or describe the farm’s fields?",
  ]);
  expect(hikes.find((hike) => hike.id === 5)?.missions).toEqual([
    "Find the old Cushwa Warehouse.",
    "Find the wide basin where canal boats could turn around.",
    "Count the stone arches of the Conococheague Aqueduct.",
    "Find the Railroad Lift Bridge. Which part moved up to let boats pass?",
    "At Lock 44, point to the higher and lower ends. How would a boat get from one to the other?",
  ]);
  expect(hikes.find((hike) => hike.id === 6)?.missions).toEqual([
    "Find the ruins of a historic mill and imagine what it looked like when operating.",
    "Find a historic water channel or millrace and explain how flowing water could power machinery.",
    "Locate John Brown’s Fort and the marker identifying its original location.",
    "At The Point, find where the Potomac and Shenandoah rivers come together.",
    "Visit the Lower Town Bookshop and collect a passport stamp.",
  ]);
  expect(hikes.find((hike) => hike.id === 4)?.missions).toEqual([
    "Follow Antietam Creek until you can see it bend.",
    "Find a trail marker on the Snavely Ford loop and use it to check your direction.",
    "Count the stone arches at Burnside Bridge.",
    "Match the witness sycamore beside the bridge to the young tree in Gardner’s 1862 photo.",
    "Look up at the steep bank across the creek. What could someone up there see that someone on the bridge couldn’t?",
  ]);
  expect(hikes.find((hike) => hike.id === 7)?.missions).toEqual([
    "Spot a red trail blaze from the trail and explain how blazes help hikers stay on the route.",
    "Find three signs of winter in the forest, such as bare branches, frost, animal tracks or ice.",
    "From the designated viewing area, count the visible cascades. If winter flow is low, count the rock ledges water flows over.",
    "Without leaving the trail, spot a boulder or exposed rock and look for cracks, layers or other clues to how it changes over time.",
    "Sign the First Day Hike binder at the Falls Trailhead, collect the official 2027 sticker and share your favorite Six Hikes of Christmas memory.",
  ]);
  expect(loadRecords().records).toEqual([]);
});

it("loads a previously saved Blue Blazes entry and its two mission checks", () => {
  const blueBlazes = hikes.find((hike) => hike.id === 3)!;
  expect(blueBlazes.slug).toBe("blue-blazes");
  expect(STORAGE_KEY).toBe("snally.christmas-hikes.2026");
  const now = new Date().toISOString();
  const savedEntry = {
    hikeId: 3,
    completed: true,
    completedDate: "2026-12-01",
    actualDistanceMiles: 2.4,
    weather: [],
    discoveries: [],
    passportStampCollected: false,
    missionCompleted: true,
    secondMissionCompleted: true,
    completedEntireHike: true,
    favoritePart: "We found the still together.",
    createdAt: now,
    updatedAt: now,
  };
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ schemaVersion: 1, challengeYear: 2026, records: [savedEntry] }),
  );
  window.location.hash = "#record/blue-blazes";
  renderApp();

  expect(loadRecords().records).toEqual([savedEntry]);

  expect(screen.getByRole("heading", { name: "Blue Blazes Whiskey Still" })).toBeVisible();
  expect(
    screen.getByRole("checkbox", { name: "Trail mission · Find the old still." }),
  ).toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Trail mission · Spot the creek beside the trail." }),
  ).toBeChecked();
  expect(screen.getByDisplayValue("We found the still together.")).toBeVisible();
});
