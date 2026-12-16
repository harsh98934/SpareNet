import { SEED_ADMIN_USER, SEED_ORGANIZATIONS } from './data/organizations';
import { SEED_PARTS } from './data/parts';
import { SEED_REQUESTS } from './data/requests';
import { SEED_NOTIFICATIONS } from './data/notifications';
import { SEED_REPORTS } from './data/reports';
import { PART_AVAILABILITY } from '../constants/categories';

const DB_STORAGE_KEY = 'sparelink_mock_db_v1';

function createInitialDb() {
  return {
    organizations: structuredClone(SEED_ORGANIZATIONS),
    adminUser: structuredClone(SEED_ADMIN_USER),
    parts: structuredClone(SEED_PARTS),
    requests: structuredClone(SEED_REQUESTS),
    notifications: structuredClone(SEED_NOTIFICATIONS),
    reports: structuredClone(SEED_REPORTS),
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.organizations) && Array.isArray(parsed.parts)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data if localStorage is corrupted
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db) {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in mock mode
  }
}

export function getDb() {
  return loadDb();
}

export function updateDb(updater) {
  const db = loadDb();
  const next = updater(db) || db;
  saveDb(next);
  return next;
}

export function resetMockDb() {
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

export function computePartAvailability(quantity) {
  const qty = Number(quantity) || 0;
  if (qty <= 0) return PART_AVAILABILITY.OUT_OF_STOCK;
  if (qty <= 4) return PART_AVAILABILITY.LOW_STOCK;
  return PART_AVAILABILITY.AVAILABLE;
}
