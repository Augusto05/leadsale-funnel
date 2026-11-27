import { useState, useEffect, useCallback } from 'react';
import type { DailyRecord, OfficeId, OfficePremises } from '../types/funnel';
import { INITIAL_DAILY_RECORDS } from '../data/dailySeed';
import { DEFAULT_PREMISES } from '../data/rulesAndDetails';

const STORAGE_RECORDS_KEY = 'leadsale_c6_funnel_records_v1';
const STORAGE_PREMISES_KEY = 'leadsale_c6_funnel_premises_v1';
const STORAGE_DELETED_IDS_KEY = 'leadsale_c6_funnel_deleted_seed_ids_v1';

export function useFunnelData() {
  const [customRecords, setCustomRecords] = useState<DailyRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_RECORDS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [deletedSeedIds, setDeletedSeedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DELETED_IDS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [premisesMap, setPremisesMap] = useState<Record<OfficeId, OfficePremises>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREMISES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          SISCOM: { ...DEFAULT_PREMISES.SISCOM, ...parsed.SISCOM },
          ABJ: { ...DEFAULT_PREMISES.ABJ, ...parsed.ABJ },
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PREMISES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(customRecords));
    } catch {
      // ignore
    }
  }, [customRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DELETED_IDS_KEY, JSON.stringify(deletedSeedIds));
    } catch {
      // ignore
    }
  }, [deletedSeedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREMISES_KEY, JSON.stringify(premisesMap));
    } catch {
      // ignore
    }
  }, [premisesMap]);

  // Merge seed + custom overrides (custom record with same id overrides seed)
  const customIds = new Set(customRecords.map((r) => r.id));
  const deletedSet = new Set(deletedSeedIds);

  const allDailyRecords: DailyRecord[] = [
    ...INITIAL_DAILY_RECORDS.filter((r) => !deletedSet.has(r.id) && !customIds.has(r.id)),
    ...customRecords,
  ].sort((a, b) => a.date.localeCompare(b.date));

  const upsertDailyRecord = useCallback((record: Omit<DailyRecord, 'id'>) => {
    const id = `${record.officeId}|${record.channel}|${record.date}`;
    const fullRecord: DailyRecord = { ...record, id, isCustom: true };
    setDeletedSeedIds((prev) => prev.filter((item) => item !== id));
    setCustomRecords((prev) => {
      const filtered = prev.filter((r) => r.id !== id);
      return [...filtered, fullRecord];
    });
  }, []);

  const upsertBatchRecords = useCallback((records: Omit<DailyRecord, 'id'>[]) => {
    if (records.length === 0) return;
    const incomingWithId: DailyRecord[] = records.map((r) => ({
      ...r,
      id: `${r.officeId}|${r.channel}|${r.date}`,
      isCustom: true,
    }));
    const incomingIds = new Set(incomingWithId.map((r) => r.id));
    setDeletedSeedIds((prev) => prev.filter((id) => !incomingIds.has(id)));
    setCustomRecords((prev) => {
      const kept = prev.filter((r) => !incomingIds.has(r.id));
      return [...kept, ...incomingWithId];
    });
  }, []);

  const deleteDailyRecord = useCallback((id: string) => {
    const isSeed = INITIAL_DAILY_RECORDS.some((r) => r.id === id);
    if (isSeed) {
      setDeletedSeedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
    setCustomRecords((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updatePremises = useCallback((officeId: OfficeId, updated: OfficePremises) => {
    setPremisesMap((prev) => ({
      ...prev,
      [officeId]: updated,
    }));
  }, []);

  const resetAllCustomChanges = useCallback(() => {
    setCustomRecords([]);
    setDeletedSeedIds([]);
    setPremisesMap(DEFAULT_PREMISES);
    localStorage.removeItem(STORAGE_RECORDS_KEY);
    localStorage.removeItem(STORAGE_DELETED_IDS_KEY);
    localStorage.removeItem(STORAGE_PREMISES_KEY);
  }, []);

  return {
    allDailyRecords,
    customRecordsCount: customRecords.length + deletedSeedIds.length,
    premisesMap,
    upsertDailyRecord,
    upsertBatchRecords,
    deleteDailyRecord,
    updatePremises,
    resetAllCustomChanges,
  };
}
