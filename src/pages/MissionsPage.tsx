import { ArrowLeft } from "lucide-react";
import { IllustratedTrailMap } from "../components/IllustratedTrailMap";
import { TrailPhoto } from "../components/TrailPhoto";
import { useRecords } from "../context/RecordsContext";

export function MissionsPage() {
  const { edition } = useRecords();

  return (
    <div className="page missions-page">
      <a className="back-link" href="#adventures">
        <ArrowLeft size={19} aria-hidden="true" /> All adventures
      </a>
      <header className="page-heading">
        <h1>Trail missions</h1>
      </header>
      <div className="mission-grid">
        {edition.hikes.map((hike) => (
          <section className="paper-card trail-mission" key={hike.id}>
            <span className="eyebrow">
              {`${hike.optional ? "Bonus Adventure · " : ""}Hike ${hike.scheduleNumber ?? hike.id}`}
            </span>
            <h2>{hike.name}</h2>
            {hike.missionNote && <p className="mission-note">{hike.missionNote}</p>}
            <ol>
              {(hike.missions ?? [hike.mission, hike.secondMission]).map((mission, index) => (
                <li key={mission}>
                  {hike.missionTitles?.[index] && <strong>{hike.missionTitles[index]} </strong>}
                  <span>{mission}</span>
                </li>
              ))}
            </ol>
            {hike.story?.photo && <TrailPhoto photo={hike.story.photo} />}
            {hike.story && (
              <details className="more-history">
                <summary>Read the trail story</summary>
                <h3>{hike.story.title}</h3>
                <p className="story-text">{hike.story.text}</p>
                <p>{hike.story.findIt}</p>
              </details>
            )}
            {hike.trailMap && (
              <details className="more-history">
                <summary>See the illustrated {hike.event ? "site" : "trail"} map</summary>
                <IllustratedTrailMap hike={hike} />
              </details>
            )}
            <a className="text-link" href={`#adventure/${hike.slug}`}>
              Open adventure
            </a>
          </section>
        ))}
      </div>
    </div>
  );
}
