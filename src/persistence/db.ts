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
    folders,
    habits,
    goals,
    timeEntries,
    activeTimers,
    focusSessions,
    automationRules,
    automationLogs,
    reviews,
    activities,
    preferencesList,
    backups,
    authUsers,
    creativePosts,
    metaList,
  ] = await Promise.all([
    getAllFromStore<Task>('tasks', dbName),
    getAllFromStore<Project>('projects', dbName),
    getAllFromStore<CalendarEvent>('events', dbName),
    getAllFromStore<Note>('notes', dbName),
    getAllFromStore<Notebook>('notebooks', dbName),
    getAllFromStore<NoteFolder>('folders', dbName),
    getAllFromStore<Habit>('habits', dbName),
    getAllFromStore<Goal>('goals', dbName),
    getAllFromStore<TimeEntry>('timeEntries', dbName),
    getAllFromStore<ActiveTimer>('activeTimer', dbName),
    getAllFromStore<FocusSession>('focusSessions', dbName),
    getAllFromStore<AutomationRule>('automationRules', dbName),
    getAllFromStore<AutomationLog>('automationLogs', dbName),
    getAllFromStore<ReviewEntry>('reviews', dbName),
    getAllFromStore<ActivityItem>('activities', dbName),
    getAllFromStore<UserPreferences>('preferences', dbName),
    getAllFromStore<BackupSnapshot>('backups', dbName),
    getAllFromStore<AuthUserRecord>('authUsers', dbName),
    getAllFromStore<CreativePost>('creativePosts', dbName),
    getAllFromStore<{ id: string; initialized: boolean }>('meta', dbName),
  ]);

  const initialized = metaList.some((m) => m.id === 'bootstrap' && m.initialized);

  return {
    tasks,
    projects,
    events,
    notes,
    notebooks,
    folders,
    habits,
    goals,
    timeEntries,
    activeTimer: activeTimers[0] ?? null,
    focusSessions,
    automationRules,
    automationLogs: automationLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    reviews: reviews.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    activities: activities.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    preferences: preferencesList[0] ?? DEFAULT_PREFERENCES,
    backups: backups.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    authUsers,
    creativePosts: creativePosts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    initialized,
  };
}

export async function exportWorkspacePayload(dbName = DB_NAME): Promise<WorkSphereExportPayload> {
  const state = await loadFullState(dbName);
  return {
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    tasks: state.tasks,
    projects: state.projects,
    events: state.events,
    notes: state.notes,
    notebooks: state.notebooks,
    folders: state.folders,
    habits: state.habits,
    goals: state.goals,
    timeEntries: state.timeEntries,
    activeTimer: state.activeTimer,
    focusSessions: state.focusSessions,
    automationRules: state.automationRules,
    automationLogs: state.automationLogs,
    reviews: state.reviews,
    activities: state.activities,
    preferences: state.preferences,
  };
}

export function migrateImportPayload(raw: unknown): WorkSphereExportPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file: expected a JSON object.');
  }
  const obj = raw as Partial<WorkSphereExportPayload>;
  if (!Array.isArray(obj.tasks) || !Array.isArray(obj.projects)) {
    throw new Error('Invalid WorkSphere backup: missing tasks or projects collections.');
  }

  return {
    schemaVersion: DB_VERSION,
    exportedAt: obj.exportedAt ?? new Date().toISOString(),
    tasks: obj.tasks,
    projects: obj.projects,
    events: Array.isArray(obj.events) ? obj.events : [],
    notes: Array.isArray(obj.notes) ? obj.notes : [],
    notebooks: Array.isArray(obj.notebooks) ? obj.notebooks : [],
    folders: Array.isArray(obj.folders) ? obj.folders : [],
    habits: Array.isArray(obj.habits) ? obj.habits : [],
    goals: Array.isArray(obj.goals) ? obj.goals : [],
    timeEntries: Array.isArray(obj.timeEntries) ? obj.timeEntries : [],
    activeTimer: obj.activeTimer ?? null,
    focusSessions: Array.isArray(obj.focusSessions) ? obj.focusSessions : [],
    automationRules: Array.isArray(obj.automationRules) ? obj.automationRules : [],
    automationLogs: Array.isArray(obj.automationLogs) ? obj.automationLogs : [],
    reviews: Array.isArray(obj.reviews) ? obj.reviews : [],
    activities: Array.isArray(obj.activities) ? obj.activities : [],
    preferences: obj.preferences
      ? { ...DEFAULT_PREFERENCES, ...obj.preferences, id: 'default' }
      : DEFAULT_PREFERENCES,
  };
}

export async function importWorkspacePayload(
  raw: unknown,
  dbName = DB_NAME,
  preserveBackups = true
): Promise<WorkSphereExportPayload> {
  const migrated = migrateImportPayload(raw);
  const existingBackups = preserveBackups ? await getAllFromStore<BackupSnapshot>('backups', dbName) : [];

  for (const store of STORE_NAMES) {
    if ((store === 'backups' && preserveBackups) || store === 'authUsers' || store === 'creativePosts') continue;
    await clearStore(store, dbName);
  }

  await Promise.all([
    bulkPutItems('tasks', migrated.tasks, dbName),
    bulkPutItems('projects', migrated.projects, dbName),
    bulkPutItems('events', migrated.events, dbName),
    bulkPutItems('notes', migrated.notes, dbName),
    bulkPutItems('notebooks', migrated.notebooks, dbName),
    bulkPutItems('folders', migrated.folders, dbName),
    bulkPutItems('habits', migrated.habits, dbName),
    bulkPutItems('goals', migrated.goals, dbName),
    bulkPutItems('timeEntries', migrated.timeEntries, dbName),
    migrated.activeTimer ? putItem('activeTimer', migrated.activeTimer, dbName) : Promise.resolve(),
    bulkPutItems('focusSessions', migrated.focusSessions, dbName),
    bulkPutItems('automationRules', migrated.automationRules, dbName),
    bulkPutItems('automationLogs', migrated.automationLogs, dbName),
    bulkPutItems('reviews', migrated.reviews, dbName),
    bulkPutItems('activities', migrated.activities, dbName),
    putItem('preferences', migrated.preferences, dbName),
    putItem('meta', { id: 'bootstrap', initialized: true }, dbName),
    !preserveBackups ? bulkPutItems('backups', existingBackups, dbName) : Promise.resolve(),
  ]);

  return migrated;
}

export async function createBackupSnapshot(label: string, dbName = DB_NAME): Promise<BackupSnapshot> {
  const payload = await exportWorkspacePayload(dbName);
  const itemCount =
    payload.tasks.length +
    payload.projects.length +
    payload.events.length +
    payload.notes.length +
    payload.habits.length +
    payload.goals.length +
    payload.timeEntries.length;

  const snapshot: BackupSnapshot = {
    id: generateId('bkp'),
    label: label.trim() || `Snapshot ${new Date().toLocaleString()}`,
    createdAt: new Date().toISOString(),
    payloadJson: JSON.stringify(payload),
    itemCount,
  };

  await putItem('backups', snapshot, dbName);
  return snapshot;
}

export async function clearAllWorkspaceData(dbName = DB_NAME): Promise<void> {
  for (const store of STORE_NAMES) {
    if (store === 'backups' || store === 'authUsers' || store === 'creativePosts') continue;
    await clearStore(store, dbName);
  }
  await putItem('preferences', DEFAULT_PREFERENCES, dbName);
  await putItem('meta', { id: 'bootstrap', initialized: true }, dbName);
}
