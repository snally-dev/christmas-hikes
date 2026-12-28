export type Difficulty = "easy" | "moderate" | "hard";
export type RouteType = "loop" | "out_and_back" | "combined";
export type RouteProvider = "alltrails" | "nps";
export type Feeling = "amazing" | "happy" | "proud" | "tired" | "challenged" | "disliked";
export type Weather = "sunny" | "cloudy" | "windy" | "rainy" | "snowy" | "cold";
export type Discovery =
  | "wildlife"
  | "animal_tracks"
  | "beautiful_view"
  | "history"
  | "water"
  | "rocks"
  | "mysterious"
  | "unexpected";

export interface AdventureDefinition {
  id: number;
  /** Bonus adventures remain available but do not count toward the challenge goal. */
  optional?: boolean;
  scheduleNumber?: number;
  slug: string;
  name: string;
  subtitle?: string;
  missionTitles?: string[];
  park: string;
  parkType?: string;
  location?: string;
  region?: string;
  parkCode: string;
  parkUrl: string;
  address: string;
  drivingDestination?: string;
  arrivalNote?: string;
  feeNote?: string;
  feeUrl?: string;
  secondaryWayfindingLink?: { label: string; url: string; detail?: string };
  alternateParking?: { name: string; destination: string; detail: string; sourceUrl?: string };
  trailhead: {
    name: string;
    coordinates?: { latitude: number; longitude: number };
    coordinateAccuracy?: "approximate" | "exact";
  };
  description: string;
  distanceMiles: number;
  /** Reference mileage for a completed legacy outing when no actual distance was journaled. */
  completedDistanceMiles?: number;
  distanceEstimated: boolean;
  distanceLabel?: string;
  elevationGainFeet?: number;
  elevationGainLabel?: string;
  elevationLossFeet?: number;
  minElevationFeet?: number;
  maxElevationFeet?: number;
  durationMinutes?: number;
  durationRecorded?: boolean;
  event?: { name: string; detail: string; email: string; note: string };
  itinerary?: string[];
  relatedTrailNote?: string;
  relatedAllTrails?: { id: number; url: string; label: string };
  museumNote?: string;
  kidsActivity?: { label: string; url: string; detail?: string };
  durationLabel?: string;
  allTrailsTimeLabel?: string;
  allTrailsRouteType?: "verified" | "custom";
  routeProvider?: RouteProvider;
  statsSource?: "alltrails" | "savedRouteProfile" | "calendar" | "nps" | "atc" | "dnr";
  difficulty: Difficulty;
  routeType?: RouteType;
  returnsToStart?: boolean;
  mission: string;
  secondMission: string;
  missions?: string[];
  missionNote?: string;
  resources?: { label: string; url: string }[];
  routeGeometryVerified?: boolean;
  difficultyNote?: string;
  statsNote?: string;
  seasonalNotes?: string[];
  highlights: string[];
  routeNotes: string;
  trailName?: string;
  trailTags?: string[];
  trailMap?: {
    image: string;
    fallbackImage: string;
    alt: string;
    note?: string;
  };
  trailUrl: string;
  allTrails?: { id?: number; rating?: number; url: string; embedUrl?: string; label?: string };
  routeSources?: {
    nps: { url: string; description: string; label?: string };
    allTrails?: { url: string; description: string; label?: string };
  };
  story?: {
    photo?: { image: string; alt: string; caption: string; url: string };
    title: string;
    text: string;
    findIt: string;
    oneMoreThing: string;
    sources: { label: string; url: string }[];
    moreHistorySources: { label: string; url: string }[];
  };
  passportStamp: { name: string; address: string; url: string; detail?: string };
  badge: { name: string; unlockedImage: string; lockedImage: string };
}

export interface AdventureRecord {
  hikeId: number;
  plannedDate?: string;
  completed: boolean;
  completedDate?: string;
  startTime?: string;
  endTime?: string;
  actualDistanceMiles?: number;
  durationMinutes?: number;
  temperatureF?: number;
  feelings?: Feeling[];
  rating?: number;
  weather: Weather[];
  discoveries: Discovery[];
  passportStampCollected: boolean;
  juniorRangerBadgeEarned?: boolean;
  missionCompleted?: boolean;
  secondMissionCompleted?: boolean;
  missionsCompleted?: boolean[];
  missionProgressVersion?: number;
  legacyMissionCompletions?: { version: number; completed: boolean[] };
  spottedFourSquirrels?: boolean;
  completedEntireHike: boolean;
  favoritePart?: string;
  biggestSurprise?: string;
  wouldHikeAgain?: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrailMasterAward {
  date: string;
  stats: { adventures: number; bonusAdventures: number; miles: number; stamps: number };
}

export interface ChallengeKeepsake {
  previousAward?: TrailMasterAward;
  finalMemory?: string;
}

export interface StorageEnvelope extends ChallengeKeepsake {
  lineupVersion: 2;
  schemaVersion: 1;
  challengeYear: number;
  exportedAt?: string;
  records: AdventureRecord[];
}
