import { useState } from "react";
import { ChallengePatches } from "../components/ChallengePatches";
import { ArrowLeft, Printer } from "lucide-react";
import { useRecords } from "../context/RecordsContext";
import { badgeUrl } from "../data/hikes";
import { formatDate } from "../lib/storage";

export function CertificatePage() {
  const { edition, season, finalMemory, saveMemory } = useRecords();
  const [memory, setMemory] = useState(finalMemory ?? "");
  const [saved, setSaved] = useState(false);
  const { master } = season;
  const estimatedMiles =
    master && "plannedMiles" in master.stats && typeof master.stats.plannedMiles === "number"
      ? master.stats.plannedMiles
      : 0;

  return (
    <div className="page certificate-page">
      <a href="#collection" className="back-link">
        <ArrowLeft size={19} /> Back to collection
      </a>
      {master ? (
        <>
          <article className="certificate">
            <p className="eyebrow">
              {edition.title} · {edition.year}
            </p>
            <h1>Certificate of Achievement</h1>
            <img
              src={badgeUrl(edition.completionBadge.unlockedImage)}
              alt=""
              width={281}
              height={445}
            />
            <h2>{edition.completionBadge.name}</h2>
            <ChallengePatches />
            <p>
              Celebrating an explorer who completed all {edition.goal} required winter hikes in the
              Six Hikes of Christmas challenge.
              {master.stats.bonusAdventures
                ? ` Plus ${master.stats.bonusAdventures} bonus adventure${master.stats.bonusAdventures === 1 ? "" : "s"}.`
                : ""}
            </p>
            <dl>
              <div>
                <dt>Date completed</dt>
                <dd>{formatDate(master.date)}</dd>
              </div>
              <div>
                <dt>Miles explored</dt>
                <dd>{master.stats.miles.toFixed(1)}</dd>
              </div>
              <div>
                <dt>Passport stamps</dt>
                <dd>{master.stats.stamps}</dd>
              </div>
            </dl>
            {estimatedMiles > 0 && (
              <p className="certificate-estimate">
                Includes {estimatedMiles.toFixed(1)} mi from route estimates for hikes without
                recorded mileage.
              </p>
            )}
            {finalMemory && <blockquote className="final-memory">“{finalMemory}”</blockquote>}
          </article>
          <form
            className="paper-card keepsake-editor print-control"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(saveMemory(memory));
            }}
          >
            <label htmlFor="final-memory">
              If you could relive one moment from all six adventures, which would you choose?
            </label>
            <textarea
              id="final-memory"
              rows={3}
              value={memory}
              maxLength={300}
              placeholder="Optional · Add a memory to your certificate and journal"
              onChange={(event) => {
                setMemory(event.target.value);
                setSaved(false);
              }}
            />
            <button type="submit" className="button button--secondary">
              Save memory
            </button>
            <span role="status">{saved && (finalMemory ? "Memory saved" : "Memory cleared")}</span>
          </form>
          <button className="button button--primary print-control" onClick={() => window.print()}>
            <Printer /> Print certificate
          </button>
        </>
      ) : (
        <section className="paper-card">
          <h1>Certificate of Achievement</h1>
          <p>Earn the {edition.completionBadge.name} patch to open your certificate.</p>
        </section>
      )}
    </div>
  );
}
