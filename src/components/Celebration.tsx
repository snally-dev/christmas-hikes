import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChallengePatches } from "./ChallengePatches";
import { badgeUrl } from "../data/hikes";
import { BadgeImage } from "./BadgeImage";
import { useRecords } from "../context/RecordsContext";

export function Celebration() {
  const { celebration, clearCelebration, edition, records } = useRecords();
  const finishRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hike = edition.hikes.find((item) => item.id === celebration?.hikeId);

  useEffect(() => {
    if (!hike) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [hike]);

  if (!hike) return null;

  const finale = celebration?.trailMaster;
  const required = records.filter(
    (record) =>
      record.completed && edition.hikes.some((hike) => !hike.optional && hike.id === record.hikeId),
  );
  const miles = required.reduce((sum, record) => sum + (record.actualDistanceMiles ?? 0), 0);
  const discoveries = required.reduce((sum, record) => sum + record.discoveries.length, 0);

  const highlights = [
    required.some((record) => record.actualDistanceMiles !== undefined) &&
      `${miles.toFixed(1)} miles logged`,
    discoveries > 0 && `${discoveries}\u00a0${discoveries === 1 ? "discovery" : "discoveries"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const dismiss = () => {
    clearCelebration();
    document.getElementById("main-content")?.focus();
  };
  return (
    <div
      className="celebration-backdrop"
      role="presentation"
      onClick={(event) => event.target === event.currentTarget && dismiss()}
    >
      <section
        className={finale ? "celebration trail-master-reveal" : "celebration"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            dismiss();
          }
          if (event.key !== "Tab") return;
          const first = closeRef.current;
          const last = finishRef.current;
          if (event.shiftKey && event.target === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && event.target === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
      >
        <button
          ref={closeRef}
          className="icon-button celebration-close"
          onClick={dismiss}
          aria-label="Close celebration"
        >
          <X />
        </button>
        {finale ? (
          <>
            <span className="eyebrow">
              All {edition.goal} hikes complete · {edition.year}
            </span>
            <h2 id="celebration-title">{edition.completionBadge.name}!</h2>
            <img
              className="badge-reveal master-patch"
              width="281"
              height="445"
              src={badgeUrl(edition.completionBadge.unlockedImage)}
              alt="Christmas Trail Master patch"
            />
            <ChallengePatches lastId={hike.id} />
            <h3>{hike.badge.name} completes your set!</h3>
            <p>
              {highlights
                ? `${highlights} on your six hikes`
                : "Which of your six adventures would you do all over again?"}
            </p>
            <button
              ref={finishRef}
              className="button button--primary"
              onClick={() => {
                dismiss();
                window.location.hash = "certificate";
              }}
            >
              Open certificate &amp; keepsake
            </button>
          </>
        ) : (
          <>
            <span className="eyebrow">Adventure complete</span>
            <h2 id="celebration-title">You earned a badge!</h2>
            <div className="badge-reveal">
              <BadgeImage hike={hike} earned size="large" showStatus={false} priority />
            </div>
            <h3>{hike.badge.name}</h3>
            <p>{hike.name} is now part of your adventure story.</p>
            <button ref={finishRef} className="button button--primary" onClick={dismiss}>
              Add it to my collection
            </button>
          </>
        )}
      </section>
    </div>
  );
}
