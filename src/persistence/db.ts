import type {
  ActiveTimer,
  ActivityItem,
  AuthUserRecord,
  AutomationLog,
  AutomationRule,
  BackupSnapshot,
  CalendarEvent,
  CreativePost,
  FocusSession,
  Goal,
  Habit,
  Note,
  Notebook,
  NoteFolder,
  Project,
  ReviewEntry,
  Task,
  TimeEntry,
  UserPreferences,
  WorkSphereExportPayload,
} from '../types/domain';
import { generateId } from '../utils/dates';

export const DB_NAME = 'worksphere_productivity_os';
export const DB_VERSION = 2;

export const STORE_NAMES = [
  'tasks',
  'projects',
  'events',
  'notes',
  'notebooks',
  'folders',
  'habits',
  'goals',
  'timeEntries',
  'activeTimer',
  'focusSessions',
  'automationRules',
  'automationLogs',
  'reviews',
  'activities',
  'preferences',
  'backups',
  'meta',
  'authUsers',
  'creativePosts',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

export interface PersistedState {
  tasks: Task[];
  projects: Project[];
  events: CalendarEvent[];
  notes: Note[];
  notebooks: Notebook[];
  folders: NoteFolder[];
  habits: Habit[];
  goals: Goal[];
  timeEntries: TimeEntry[];
  activeTimer: ActiveTimer | null;
  focusSessions: FocusSession[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLog[];
  reviews: ReviewEntry[];
  activities: ActivityItem[];
  preferences: UserPreferences;
  backups: BackupSnapshot[];
  authUsers: AuthUserRecord[];
  creativePosts: CreativePost[];
  initialized: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  id: 'default',
  userName: 'Alex Rivera',
  theme: 'light',
  defaultTaskPriority: 'medium',
  defaultTaskEstimate: 45,
  dailyFocusGoalMinutes: 180,
  pomodoroFocusMinutes: 25,
  pomodoroShortBreak: 5,
  pomodoroLongBreak: 15,
  weekStartsOn: 1,
  compactDensity: false,
};

let dbPromise: Promise<IDBDatabase> | null = null;

export function resetDbConnection(): void {
  dbPromise = null;
}

export function openWorkSphereDB(dbName = DB_NAME): Promise<IDBDatabase> {
  if (dbPromise && dbName === DB_NAME) return dbPromise;

  const promise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(dbName, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      for (const store of STORE_NAMES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error('Failed to open WorkSphere IndexedDB'));
    };
  });

  if (dbName === DB_NAME) {
    dbPromise = promise;
  }
  return promise;
}

export async function getAllFromStore<T>(storeName: StoreName, dbName = DB_NAME): Promise<T[]> {
  const db = await openWorkSphereDB(dbName);
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function putItem<T extends { id: string }>(
  storeName: StoreName,
  item: T,
  dbName = DB_NAME
): Promise<void> {
  const db = await openWorkSphereDB(dbName);
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function bulkPutItems<T extends { id: string }>(
  storeName: StoreName,
  items: T[],
  dbName = DB_NAME
): Promise<void> {
  const db = await openWorkSphereDB(dbName);
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteItem(storeName: StoreName, id: string, dbName = DB_NAME): Promise<void> {
  const db = await openWorkSphereDB(dbName);
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearStore(storeName: StoreName, dbName = DB_NAME): Promise<void> {
  const db = await openWorkSphereDB(dbName);
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadFullState(dbName = DB_NAME): Promise<PersistedState> {
  const [
    tasks,
    projects,
    events,
    notes,
    notebooks,
