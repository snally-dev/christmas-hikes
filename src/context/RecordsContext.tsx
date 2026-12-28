import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { challenge, editions, type Challenge } from "../data/hikes";
import { challengeDate, seasonStatus } from "../lib/season";
import { loadRecords, saveRecords } from "../lib/storage";
import type { AdventureRecord, StorageEnvelope, ChallengeKeepsake } from "../types";

interface RecordsContextValue extends ChallengeKeepsake {
  records: AdventureRecord[];
  edition: Challenge;
  today: string;
  season: ReturnType<typeof seasonStatus>;
  saveMemory: (memory: string) => boolean;
  readFailed: boolean;
  selectYear: (year: number) => void;
  warning?: string;
  error?: string;
  celebration?: { hikeId: number; trailMaster: boolean };
  getRecord: (hikeId: number) => AdventureRecord | undefined;
  upsertRecord: (record: AdventureRecord, celebrate?: boolean) => boolean;
  replaceRecords: (backup: StorageEnvelope) => boolean;
  resetRecords: () => boolean;
  clearCelebration: () => void;
  clearMessage: () => void;
}

const RecordsContext = createContext<RecordsContextValue | null>(null);

export function RecordsProvider({ children }: { children: ReactNode }) {
  const [edition, setEdition] = useState(() => {
    try {
      const year = Number(localStorage.getItem("snally.christmas-hikes.edition"));
      return editions.find((item) => item.year === year) ?? challenge;
    } catch {
      return challenge;
    }
  });

  const selectYear = (year: number) => {
    const selected = editions.find((item) => item.year === year);
    if (!selected) return;
    setEdition(selected);
    try {
      localStorage.setItem("snally.christmas-hikes.edition", String(year));
    } catch {
      // The current selection remains usable when preferences cannot be persisted.
    }
  };

  return (
    <EditionRecords key={edition.year} edition={edition} selectYear={selectYear}>
      {children}
    </EditionRecords>
  );
}

function EditionRecords({
  children,
  edition,
  selectYear,
}: {
  children: ReactNode;
  edition: Challenge;
  selectYear: RecordsContextValue["selectYear"];
}) {
  const [initial] = useState(() => loadRecords(edition));
  const [today, setToday] = useState(() => challengeDate(edition.timeZone));

  useEffect(() => {
    const refresh = () => setToday(challengeDate(edition.timeZone));
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [edition.timeZone]);
  const [records, setRecords] = useState(initial.records);
  const [keepsake, setKeepsake] = useState<ChallengeKeepsake>({
    previousAward: initial.previousAward,
    finalMemory: initial.finalMemory,
  });
  const season = seasonStatus(edition, records, today, keepsake.previousAward);
  const [readFailed, setReadFailed] = useState(Boolean(initial.warning));
  const [warning, setWarning] = useState(initial.warning);
  const [error, setError] = useState<string>();
  const [celebration, setCelebration] = useState<RecordsContextValue["celebration"]>();

  const commit = (next: AdventureRecord[], extras: ChallengeKeepsake) => {
    try {
      saveRecords(next, edition, extras);
      setRecords(next);
      setKeepsake({ previousAward: extras.previousAward, finalMemory: extras.finalMemory });
      setReadFailed(false);
      setWarning(undefined);
      setError(undefined);
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your adventure could not be saved.");
      return false;
    }
  };

  const value: RecordsContextValue = {
    records,
    edition,
    today,
    ...keepsake,
    readFailed,
    season,
    saveMemory: (memory) =>
      !readFailed &&
      !!season.master &&
      commit(records, { ...keepsake, finalMemory: memory.trim() || undefined }),
    selectYear,
    warning,
    error,
    celebration,
    getRecord: (hikeId) => records.find((record) => record.hikeId === hikeId),
    upsertRecord: (record, celebrate = false) => {
      if (readFailed) {
        setError(initial.warning);
        return false;
      }
      const next = [...records.filter((item) => item.hikeId !== record.hikeId), record].sort(
        (a, b) => a.hikeId - b.hikeId,
      );
      if (!commit(next, keepsake)) return false;
      // A date correction can earn the award even on an already completed hike.
      const trailMaster = !season.master && !!seasonStatus(edition, next, today).master;
      if (celebrate || trailMaster) setCelebration({ hikeId: record.hikeId, trailMaster });
      return true;
    },
    replaceRecords: (backup) => commit(backup.records, backup),
    resetRecords: () => commit([], {}),
    clearCelebration: () => setCelebration(undefined),
    clearMessage: () => {
      setWarning(undefined);
      setError(undefined);
    },
  };

  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>;
}

export function useRecords() {
  const context = useContext(RecordsContext);
  if (!context) throw new Error("useRecords must be used inside RecordsProvider");
  return context;
}
