import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DashboardOverviewData, PatientSummaryData, RoleKey } from '@/lib/linkcare-data';

export type DashboardCacheEntry = {
  dashboard: DashboardOverviewData;
  patientSummary: Pick<PatientSummaryData, 'name' | 'age' | 'location'>;
  linkedPatients: string[];
  roleKey: RoleKey;
};

const CACHE_KEY_PREFIX = 'linkcare.dashboard.cache.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDashboardCacheEntry(value: unknown): value is DashboardCacheEntry {
  if (!isRecord(value) || !isRecord(value.dashboard) || !isRecord(value.patientSummary)) {
    return false;
  }

  const { dashboard, patientSummary } = value;
  const validRole = value.roleKey === 'cuidador' || value.roleKey === 'familiar' || value.roleKey === 'medico';

  return (
    typeof dashboard.patientName === 'string'
    && typeof dashboard.patientMeta === 'string'
    && typeof dashboard.summary === 'string'
    && Array.isArray(dashboard.medications)
    && dashboard.medications.every((item) => isRecord(item)
      && typeof item.id === 'string'
      && typeof item.name === 'string'
      && typeof item.time === 'string'
      && typeof item.status === 'string')
    && Array.isArray(dashboard.alerts)
    && dashboard.alerts.every((item) => typeof item === 'string')
    && Array.isArray(dashboard.annotations)
    && dashboard.annotations.every((item) => isRecord(item)
      && typeof item.title === 'string'
      && typeof item.detail === 'string'
      && typeof item.author === 'string')
    && typeof patientSummary.name === 'string'
    && typeof patientSummary.age === 'string'
    && typeof patientSummary.location === 'string'
    && Array.isArray(value.linkedPatients)
    && value.linkedPatients.every((item) => typeof item === 'string')
    && validRole
  );
}

function getCacheKey(userId: string) {
  return `${CACHE_KEY_PREFIX}${userId}`;
}

export async function readDashboardCache(userId: string): Promise<DashboardCacheEntry | null> {
  const key = getCacheKey(userId);
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    await AsyncStorage.removeItem(key);
    return null;
  }

  if (isDashboardCacheEntry(parsed)) return parsed;

  await AsyncStorage.removeItem(key);
  return null;
}

export async function writeDashboardCache(userId: string, entry: DashboardCacheEntry): Promise<void> {
  await AsyncStorage.setItem(getCacheKey(userId), JSON.stringify(entry));
}

export async function clearDashboardCaches(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const cacheKeys = keys.filter((key) => key.startsWith(CACHE_KEY_PREFIX));
  if (cacheKeys.length) await AsyncStorage.multiRemove(cacheKeys);
}
