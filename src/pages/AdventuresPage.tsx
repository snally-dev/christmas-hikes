import { Check, Compass } from "lucide-react";
import { BadgeImage } from "../components/BadgeImage";
import { useRecords } from "../context/RecordsContext";
import { assetUrl, badgeUrl } from "../data/hikes";
import { allTrailsUrl, useRouteSettings } from "../data/privateRoutes";
import { formatDate } from "../lib/storage";

const seasonalHeadings = {
  before: "Your winter adventure begins soon!",
  open: "Your winter adventure awaits!",
  final: "One last day of Christmas adventures!",
  master: "Christmas Trail Master!",
  after: "The season has ended, but the adventure continues.",
};

export function AdventuresPage() {
  const { records, edition, season, previousAward } = useRecords();
  const { hikes, goal } = edition;
  const settings = useRouteSettings();
  const collectionUrl = allTrailsUrl(edition.allTrailsCollectionUrl ?? settings?.collectionUrl);
  const { phase, master, stats, remainingMiles } = season;
  const reportingFinale =
    stats.adventures === goal - 1 &&
    hikes.some(
      (hike) =>
        hike.slug === "south-mountain" &&
        !records.some((record) => record.hikeId === hike.id && record.completed),
    );
  const encouragement =
    stats.adventures === 0
      ? "Pick any trail to start your passport."
      : reportingFinale
        ? "Five patches earned! Be a reporter at South Mountain. What headline would you give your six hikes?"
        : stats.adventures < goal
          ? "Every trail has a new story to bring home."
          : "You’ve collected all the required trail patches!";

  return (
    <div className="page adventures-page">
      <section className="hero-panel" aria-labelledby="adventures-title">
        <img
          className="passport-logo"
          src={assetUrl("branding/logo.webp")}
          width={727}
          height={644}
          alt=""
          fetchPriority="high"
        />
        <div className="hero-copy">
          <h1 id="adventures-title" className="visually-hidden">
            {edition.title}
          </h1>
          <span className="eyebrow">Adventure Passport</span>
          <h2>{seasonalHeadings[phase]}</h2>
          {master ? (
            <div className="home-award">
              <img src={badgeUrl(edition.completionBadge.unlockedImage)} alt="" />
              <div>
                <p>
                  {previousAward
                    ? "Earned with the earlier lineup on "
                    : "Completed the challenge on "}
                  {formatDate(master.date)}
                  {master.stats.bonusAdventures
                    ? ` · plus ${master.stats.bonusAdventures} bonus`
                    : ""}
                </p>
                <a href="#certificate">View your certificate</a>
              </div>
            </div>
          ) : (
            <>
              <p>
                {phase === "after"
                  ? "Keep exploring and adding badges to your collection."
                  : encouragement}
              </p>
            </>
          )}
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label={`${stats.adventures} of ${goal} required hikes completed`}
          aria-valuenow={stats.adventures}
          aria-valuemin={0}
          aria-valuemax={goal}
        >
          <span style={{ width: `${(stats.adventures / goal) * 100}%` }} />
        </div>
        <dl className="summary-row">
          <div>
            <dt>Required badges</dt>
            <dd>
              {stats.adventures} / {goal}
            </dd>
          </div>
          <div>
            <dt>Miles explored</dt>
            <dd>{stats.miles.toFixed(2)}</dd>
          </div>
          <div>
            <dt>Planned miles left</dt>
            <dd>{remainingMiles.toFixed(2)}</dd>
          </div>
          <div>
            <dt>Passport stamps</dt>
            <dd>{stats.stamps}</dd>
          </div>
        </dl>
        {stats.bonusAdventures > 0 && (
          <p className="mileage-breakdown">
            {stats.bonusAdventures} bonus adventure{stats.bonusAdventures === 1 ? "" : "s"}{" "}
            completed
          </p>
        )}
        {stats.adventures + stats.bonusAdventures > 0 && (
          <p className="mileage-breakdown">
            {stats.plannedMiles.toFixed(2)} mi from planned routes · {stats.actualMiles.toFixed(2)}{" "}
            mi recorded in the journal
          </p>
        )}
      </section>

      <section className="section-heading">
        <div>
          <h2>Choose an adventure</h2>
          <p>
            {goal} required hikes + {hikes.filter((hike) => hike.optional).length} bonus adventures
            · {edition.targetMiles.toFixed(2)} planned miles ·{" "}
            {edition.targetElevationGainFeet?.toLocaleString() ?? "—"} ft known climb
          </p>
          <p className="route-summary-note">
            Catoctin Furnace and South Mountain are about 2 miles each. Climb is published for{" "}
            {edition.targetElevationGainKnownHikes} required hikes. Bonus miles are separate.
          </p>
        </div>
        <a className="button button--secondary" href="#missions">
          <Compass aria-hidden="true" /> Trail missions
        </a>
      </section>

      {collectionUrl && (
        <p>
          <a className="text-link" href={collectionUrl} target="_blank" rel="noreferrer">
            View AllTrails Collection
          </a>
        </p>
      )}

      <div className="adventure-grid">
        {hikes.map((hike, index) => {
          const record = records.find((item) => item.hikeId === hike.id);
          const earned = Boolean(record?.completed);
          return (
            <a
              className={`adventure-card ${earned ? "is-complete" : ""}`}
              href={`#adventure/${hike.slug}`}
              key={hike.id}
            >
              <BadgeImage hike={hike} earned={earned} priority={index < 3} showStatus={false} />
              <div className="adventure-card__copy">
                <span className="eyebrow">
                  {`${hike.optional ? "Bonus Adventure · " : ""}Hike ${hike.scheduleNumber ?? hike.id}`}
                </span>
                {earned && (
                  <span className="status-chip status-chip--earned">
                    <Check size={14} /> Completed
                  </span>
                )}
                <h3>{hike.name}</h3>
                {hike.subtitle && <p>{hike.subtitle}</p>}
                <p>{hike.park}</p>
                <div className="trail-meta">
                  <span>
                    {hike.distanceEstimated && "About "}
                    {hike.distanceMiles.toFixed(1)} mi
                  </span>
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
