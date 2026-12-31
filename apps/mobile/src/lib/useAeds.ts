import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyReports, fetchOsmAeds, mergeAeds, SEED_AEDS, type Aed, type PublicReport } from '@defikarta/core';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';

const CACHE_KEY = 'aeds:v2';

interface Cached {
  osm: Aed[];
  local: Aed[];
  /** Open fault reports (absent in caches from older versions). */
  reports?: PublicReport[];
  at: string | null;
}

/**
 * Seed data shows immediately, the last good download comes from cache (works offline),
 * and fresh data replaces it when the network allows. Two sources, as on the website:
 * OSM is the source of truth; our server adds verified local records, organisation-listed devices
 * (with their maintenance status). Every point is a real device; see README → AED data.
 */
export function useAeds() {
  const [data, setData] = useState<Cached>({ osm: [], local: [], at: null });
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let current: Cached = { osm: [], local: [], at: null };
    const update = (patch: Partial<Cached>) => {
      current = { ...current, ...patch, at: new Date().toISOString() };
      if (cancelled) return;
      setData(current);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(current)).catch(() => undefined);
    };
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(CACHE_KEY);
        const c = cached ? (JSON.parse(cached) as Cached) : null;
        if (c && Array.isArray(c.osm) && Array.isArray(c.local) && !cancelled) setData((current = c));
      } catch {
        // Corrupt cache: ignore, seed is already shown.
      }
      const [osm, local] = await Promise.allSettled([fetchOsmAeds(), api<{ aeds: Aed[]; reports?: PublicReport[] }>('/api/aeds')]);
      // Only take what is really a list: a proxy or a wrong server address can answer 200 with something else.
      const osmOk = osm.status === 'fulfilled' && Array.isArray(osm.value);
      const localOk = local.status === 'fulfilled' && Array.isArray(local.value?.aeds);
      if (osmOk) update({ osm: osm.value });
      if (localOk) update({ local: local.value.aeds, reports: Array.isArray(local.value.reports) ? local.value.reports : [] });
      if (!cancelled) setOffline(!osmOk && !localOk);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** After sending a report the warning shows straight away, without another download. */
  const addReport = useCallback((r: PublicReport) => setData((d) => ({ ...d, reports: [...(d.reports ?? []).filter((x) => x.aedId !== r.aedId), r] })), []);

  const aeds = useMemo(() => applyReports(mergeAeds(data.osm, data.local.length ? data.local : SEED_AEDS), data.reports), [data]);
  return { aeds, addReport, updatedAt: data.at, offline };
}
