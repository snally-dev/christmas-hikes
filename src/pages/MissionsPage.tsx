import { ArrowLeft } from "lucide-react";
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
              {hike.optional ? "Bonus Adventure" : `Hike ${hike.scheduleNumber ?? hike.id}`}
            </span>
            <h2>{hike.name}</h2>
            {hike.missionNote && <p className="mission-note">{hike.missionNote}</p>}
            <ol>
              {(hike.missions ?? [hike.mission, hike.secondMission]).map((mission) => (
                <li key={mission}>{mission}</li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
