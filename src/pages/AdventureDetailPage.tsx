import { ArrowLeft, Check, ExternalLink, MapPin, Pencil, Route, Stamp, Star } from "lucide-react";
import { lazy, Suspense } from "react";
import { AllTrailsMap } from "../components/AllTrailsMap";
import { BadgeImage } from "../components/BadgeImage";
import { TrailPhoto } from "../components/TrailPhoto";
import { IllustratedTrailMap } from "../components/IllustratedTrailMap";
import { useRecords } from "../context/RecordsContext";
import { directionsUrl } from "../data/hikes";
import { allTrailsUrl, useRouteSettings, useTrailRoute } from "../data/privateRoutes";
import { formatDate } from "../lib/storage";
import { missionChecksFor } from "../lib/missions";

const TrailExplorer =
  import.meta.env.MODE === "private"
    ? lazy(() => import("../components/TrailExplorer"))
    : () => null;

const routeLabels = { loop: "Loop", out_and_back: "Out and back", combined: "Combined route" };

export function AdventureDetailPage({ slug }: { slug: string }) {
  const { edition, getRecord } = useRecords();
  const hike = edition.hikes.find((item) => item.slug === slug);
  const record = hike ? getRecord(hike.id) : undefined;

  const { data: route, failed } = useTrailRoute(hike?.routeGeometryVerified ? hike : undefined);
  const settings = useRouteSettings();

  if (!hike) return <NotFound />;
  const allTrails = allTrailsUrl(hike.allTrails?.url);
  const allTrailsSource = allTrailsUrl(hike.routeSources?.allTrails?.url);
  const officialRoute = hike.routeSources?.nps;
  const routeSourceUrls = new Set([officialRoute?.url, allTrailsSource]);
  const directions = directionsUrl(hike);
  const missions = hike.missions ?? [hike.mission, hike.secondMission];
  const completedMissions = missionChecksFor(hike, record);

  return (
    <div className="page detail-page">
      <a href="#adventures" className="back-link">
        <ArrowLeft size={19} /> All adventures
      </a>
      <section className="detail-hero">
        <div className="detail-badge">
          <BadgeImage hike={hike} earned={Boolean(record?.completed)} size="large" priority />
        </div>
        <div className="detail-heading">
          <span className="eyebrow">
            {hike.optional
              ? `Bonus Adventure · Hike ${hike.scheduleNumber}`
              : `Hike ${hike.scheduleNumber ?? hike.id} of ${edition.goal}`}
          </span>
          <h1>{hike.name}</h1>
          {hike.subtitle && <p className="adventure-subtitle">{hike.subtitle}</p>}
          <a className="park-link" href={hike.parkUrl} target="_blank" rel="noreferrer">
            {hike.park} <ExternalLink size={14} />
          </a>
          {(hike.location || hike.region || hike.parkType) && (
            <p className="park-meta">
              {[hike.location, hike.region, hike.parkType].filter(Boolean).join(" · ")}
            </p>
          )}
          <p>{hike.description}</p>
          {hike.event && (
            <section className="event-info">
              <h2>{hike.event.name}</h2>
              <p>{hike.event.detail}</p>
              <a className="text-link" href={`mailto:${hike.event.email}`}>
                Register by email at {hike.event.email}
              </a>
              <p>{hike.event.note}</p>
            </section>
          )}
          {hike.itinerary && (
            <section className="outing-itinerary" aria-labelledby="outing-itinerary-title">
              <h2 id="outing-itinerary-title">Explore at Your Own Pace</h2>
              <ul>
                {hike.itinerary.map((stop) => (
                  <li key={stop}>{stop}</li>
                ))}
              </ul>
            </section>
          )}
          {hike.trailTags && (
            <div className="trail-tags detail-trail-tags" aria-label="Trail tags">
              {hike.trailTags.map((tag) => (
                <span className="trail-tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="detail-facts">
            <div>
              <Route />
              <span>
                <small>Distance</small>
                <strong>
                  {hike.distanceLabel ??
                    `${hike.distanceEstimated ? "About " : ""}${hike.distanceMiles.toFixed(2)} miles`}
                </strong>
              </span>
            </div>
            <div>
              <span className="fact-symbol">▲</span>
              <span>
                <small>Difficulty</small>
                <strong className={`difficulty-badge difficulty-badge--${hike.difficulty}`}>
                  {hike.difficulty}
                </strong>
              </span>
            </div>
            <div>
              <span>
                <small>Estimated climb</small>
                <strong>
                  {hike.elevationGainLabel ??
                    (hike.elevationGainFeet !== undefined
                      ? `${Math.round(hike.elevationGainFeet)} ft`
                      : "Not published")}
                </strong>
              </span>
            </div>
            {hike.allTrails && (
              <div>
                <Star aria-hidden="true" />
                <span>
                  <small>AllTrails rating</small>
                  <strong>
                    {hike.allTrails?.rating
                      ? `${hike.allTrails.rating.toFixed(1)} / 5`
                      : "Not listed"}
                  </strong>
                </span>
              </div>
            )}
            <div>
              <span>
                <small>{hike.durationRecorded ? "Recorded outing" : "Estimated duration"}</small>
                <strong>
                  {hike.durationLabel ??
                    (hike.durationMinutes === undefined
                      ? "Not published"
                      : `${hike.durationMinutes} min`)}
                </strong>
              </span>
            </div>
            {hike.allTrailsTimeLabel && (
              <div>
                <span>
                  <small>AllTrails average</small>
                  <strong>{hike.allTrailsTimeLabel}</strong>
                </span>
              </div>
            )}
            {hike.routeType && (
              <div>
                <span>
                  <small>Route type</small>
                  <strong>
                    {hike.routeProvider === "nps"
                      ? `Official NPS ${routeLabels[hike.routeType].toLowerCase()}`
                      : routeLabels[hike.routeType]}
                  </strong>
                </span>
              </div>
            )}
            {hike.difficultyNote && <p className="fact-note">{hike.difficultyNote}</p>}
            {hike.statsNote && <p className="fact-note">{hike.statsNote}</p>}
          </div>
          <div className="detail-actions">
            {record?.completed ? (
              <div className="completed-panel">
                <div>
                  <Check />
                  <span>
                    <small>Adventure completed</small>
                    <strong>{formatDate(record.completedDate)}</strong>
                  </span>
                </div>
                <a className="button button--secondary" href={`#record/${hike.slug}`}>
                  <Pencil size={18} /> Edit journal
                </a>
              </div>
            ) : (
              <a className="button button--primary button--large" href={`#record/${hike.slug}`}>
                Record My Adventure
              </a>
            )}
            {allTrails && allTrails !== allTrailsSource && !hike.relatedTrailNote && (
              <a
                className="button button--secondary button--large"
                href={allTrails}
                target="_blank"
                rel="noopener noreferrer"
              >
                {hike.allTrails?.label ?? "Open in AllTrails"} <ExternalLink size={18} />
              </a>
            )}
          </div>
        </div>
      </section>

      {hike.routeGeometryVerified !== false ? (
        import.meta.env.MODE === "private" ? (
          route ? (
            <Suspense fallback={<p role="status">Loading trail map…</p>}>
              <TrailExplorer
                hike={hike}
                route={route}
                download={settings?.allowGpxDownload === true}
              />
            </Suspense>
          ) : (
            <p role="status">{failed ? "The trail map is unavailable." : "Loading trail map…"}</p>
          )
        ) : (
          <AllTrailsMap hike={hike} />
        )
      ) : (
        <section className="paper-card trail-explorer">
          <h2>Route maps and official park guide</h2>
          <p>
            Published trail measurements are shown separately from family outing time and any
            distance saved in your journal. Check current park conditions before setting out.
          </p>
          {(allTrails || officialRoute) && (
            <nav className="route-source-links" aria-label="Route information links">
              {allTrails && !hike.relatedTrailNote && (
                <a className="route-source-link" href={allTrails} target="_blank" rel="noreferrer">
                  <strong>{hike.routeSources?.allTrails?.label ?? "AllTrails"}</strong>
                  <span>{hike.routeSources?.allTrails?.description ?? hike.allTrails?.label}</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
              {officialRoute && (
                <a
                  className="route-source-link"
                  href={officialRoute.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <strong>{officialRoute.label ?? "NPS"}</strong>
                  <span>{officialRoute.description}</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </nav>
          )}
        </section>
      )}
      {hike.relatedTrailNote && hike.relatedAllTrails && (
        <section className="paper-card related-trail-note">
          <h2>Optional future hike</h2>
          <p>{hike.relatedTrailNote}</p>
          <a
            className="text-link"
            href={hike.relatedAllTrails.url}
            target="_blank"
            rel="noreferrer"
          >
            {hike.relatedAllTrails.label} <ExternalLink size={15} />
          </a>
        </section>
      )}
      {hike.museumNote && (
        <section className="paper-card related-trail-note">
          <h2>Museum &amp; collectibles</h2>
          <p>{hike.museumNote}</p>
          {hike.kidsActivity && (
            <p>
              <a
                className="text-link"
                href={hike.kidsActivity.url}
                target="_blank"
                rel="noreferrer"
              >
                {hike.kidsActivity.label} <ExternalLink size={15} />
              </a>
              {hike.kidsActivity.detail && <> — {hike.kidsActivity.detail}</>}
            </p>
          )}
        </section>
      )}

      <IllustratedTrailMap hike={hike} />
      {hike.story?.photo && (
        <section className="paper-card witness-card">
          <div>
            <span className="eyebrow">Then and now</span>
            <h2>Find the witness tree</h2>
            <p>
              Start at the near end of the bridge. Follow the arrow to the young sycamore. Can you
              match the bend of the road and the curve of the arches to the scene today?
            </p>
          </div>
          <TrailPhoto photo={hike.story.photo} />
        </section>
      )}

      <section className="paper-card trail-mission">
        <div className="mission-heading">
          <div>
            <span className="eyebrow">Explore as you go</span>
            <h2>Trail missions</h2>
          </div>
        </div>
        {hike.missionNote && <p className="mission-note">{hike.missionNote}</p>}
        <ol className="mission-list">
          {missions.map((mission, index) => {
            const complete = completedMissions[index];
            return (
              <li key={mission}>
                {hike.missionTitles?.[index] ? (
                  <>
                    <strong>{hike.missionTitles[index]}:</strong> {mission}
                  </>
                ) : (
                  mission
                )}
                {complete && (
                  <>
                    <span className="mission-check" aria-hidden="true">
                      ✓
                    </span>
                    <span className="visually-hidden"> Completed</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="detail-columns">
        <section className="paper-card">
          <span className="eyebrow">Trail notes</span>
          {hike.trailName && (
            <p className="trail-youre-on">
              <strong>Trail you’re on:</strong> {hike.trailName}
            </p>
          )}
          <h2>What you’ll discover</h2>
          <ul className="highlight-list">
            {hike.highlights.map((item) => (
              <li key={item}>
                <Check size={17} />
                {item}
              </li>
            ))}
          </ul>
          <p className="route-notes">{hike.routeNotes}</p>
          {hike.story && (
            <article className="look-for-story trail-story" aria-label="Trail story">
              <h3>{hike.story.title}</h3>
              <p className="story-text">{hike.story.text}</p>
              <p className="story-find-it">
                <strong>Find it:</strong> {hike.story.findIt}
              </p>
              <ul className="resource-links look-for-sources">
                {hike.story.sources
                  .filter((source) => !routeSourceUrls.has(source.url))
                  .map((source) => (
                    <li key={source.url}>
                      <a className="text-link" href={source.url} target="_blank" rel="noreferrer">
                        {source.label} <ExternalLink size={14} />
                      </a>
                    </li>
                  ))}
              </ul>
              <details className="more-history">
                <summary>More history</summary>
                <p>
                  <strong>One more thing:</strong> {hike.story.oneMoreThing}
                </p>
                <ul className="resource-links">
                  {hike.story.moreHistorySources
                    .filter(
                      (source) =>
                        !routeSourceUrls.has(source.url) &&
                        source.url !== hike.trailUrl &&
                        !hike.story?.sources.some((storySource) => storySource.url === source.url),
                    )
                    .map((source) => (
                      <li key={source.url}>
                        <a className="text-link" href={source.url} target="_blank" rel="noreferrer">
                          {source.label} <ExternalLink size={14} />
                        </a>
                      </li>
                    ))}
                </ul>
              </details>
            </article>
          )}
          {hike.routeGeometryVerified !== false &&
            hike.trailUrl !== hike.routeSources?.nps.url &&
            !hike.story?.sources.some((source) => source.url === hike.trailUrl) && (
              <a className="text-link" href={hike.trailUrl} target="_blank" rel="noreferrer">
                Official route guide or map <ExternalLink size={16} />
              </a>
            )}
          {hike.resources && (
            <ul className="resource-links">
              {hike.resources
                .filter(
                  (resource) =>
                    !routeSourceUrls.has(resource.url) && resource.url !== hike.trailUrl,
                )
                .map((resource) => (
                  <li key={resource.url}>
                    <a className="text-link" href={resource.url} target="_blank" rel="noreferrer">
                      {resource.label} <ExternalLink size={15} />
                    </a>
                  </li>
                ))}
            </ul>
          )}
          {hike.seasonalNotes && (
            <ul className="seasonal-notes">
              {hike.seasonalNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </section>
        <section className="paper-card">
          <span className="eyebrow">Find your way</span>
          <h2>Parking &amp; trailhead</h2>
          <a
            className="button button--primary drive-button"
            href={directions}
            target="_blank"
            rel="noreferrer"
          >
            Drive to parking <ExternalLink size={16} />
          </a>
          <div className="location-block">
            <MapPin />
            <div>
              <strong>{hike.trailhead.name}</strong>
              <p>{hike.arrivalNote}</p>
            </div>
          </div>
          {hike.feeNote && (
            <p className="wayfinding-note">
              <strong>Fees:</strong> {hike.feeNote}{" "}
              {hike.feeUrl && (
                <a href={hike.feeUrl} target="_blank" rel="noreferrer">
                  Current fee details <ExternalLink size={13} />
                </a>
              )}
            </p>
          )}
          {hike.secondaryWayfindingLink && (
            <div className="secondary-wayfinding">
              <strong>{hike.secondaryWayfindingLink.label}</strong>
              {hike.secondaryWayfindingLink.detail && <p>{hike.secondaryWayfindingLink.detail}</p>}
              <a
                className="text-link"
                href={hike.secondaryWayfindingLink.url}
                target="_blank"
                rel="noreferrer"
              >
                Visitor center details <ExternalLink size={14} />
              </a>
            </div>
          )}
          {hike.alternateParking && (
            <div className="alternate-parking">
              <strong>{hike.alternateParking.name}</strong>
              <p>{hike.alternateParking.detail}</p>
              <a
                className="text-link"
                href={directionsUrl(hike, hike.alternateParking.destination)}
                target="_blank"
                rel="noreferrer"
              >
                Drive to this parking lot <ExternalLink size={14} />
              </a>
              {hike.alternateParking.sourceUrl && (
                <a
                  className="alternate-parking-source"
                  href={hike.alternateParking.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lock 44 access details (NPS) <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}
          <div className="passport-inline" aria-labelledby={`passport-stamp-${hike.id}`}>
            <Stamp aria-hidden="true" />
            <div>
              <span className="eyebrow">Passport stamp</span>
              <h3 id={`passport-stamp-${hike.id}`}>{hike.passportStamp.name}</h3>
              <p>{hike.passportStamp.address}</p>
              {hike.passportStamp.detail && <p>{hike.passportStamp.detail}</p>}
              <a
                className="text-link"
                href={hike.passportStamp.url}
                target="_blank"
                rel="noreferrer"
              >
                Visitor information <ExternalLink size={16} />
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="page empty-state">
      <MapPin size={42} />
      <h1>Trail not found</h1>
      <p>This adventure is not in this edition.</p>
      <a className="button button--primary" href="#adventures">
        Back to adventures
      </a>
    </div>
  );
}
