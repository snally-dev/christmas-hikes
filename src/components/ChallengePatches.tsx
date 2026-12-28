import { useRecords } from "../context/RecordsContext";
import { badgeUrl } from "../data/hikes";

export function ChallengePatches({ lastId }: { lastId?: number }) {
  const { edition, previousAward } = useRecords();
  if (previousAward) return null;
  return (
    <div className="challenge-patches">
      {edition.hikes
        .filter((hike) => !hike.optional)
        .map((hike) => (
          <img
            key={hike.id}
            className={hike.id === lastId ? "last-patch" : undefined}
            src={badgeUrl(hike.badge.unlockedImage)}
            alt={hike.badge.name}
            width="90"
            height="90"
          />
        ))}
    </div>
  );
}
