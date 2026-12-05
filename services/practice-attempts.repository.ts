import { getSupabase } from '../lib/supabase';
import { accountStorage, captureAccount, serializeAccount } from './account-storage';
import type { AttemptHistory, AttemptRecord, PracticeAttempt } from '../types/practice-attempt.types';

const KEY = 'practice_attempts_v1';
type Account = ReturnType<typeof captureAccount>;
type State = { records: AttemptRecord[]; migrated?: boolean; lastRefreshedAt?: number; syncError?: string };
const inFlight = new Map<string, { generation: number; promise: Promise<void> }>();
const listeners = new Set<() => void>();
export function subscribePracticeHistory(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function newAttemptId(): string {
  return globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}
const finite = (n: unknown): number | null => typeof n === 'number' && Number.isFinite(n) ? n : null;

/** Scoped histories have known ownership from Package 1. Global histories stay quarantined. */
async function read(account: Account): Promise<State> {
  account.assertCurrent();
  const storage = accountStorage();
  const raw = await storage.getItem(KEY);
  const state: State = raw ? JSON.parse(raw) : { records: [] };
  if (state.records.some(r => r.attempt.ownerId !== account.owner)) throw new Error('Practice history owner mismatch');
  if (!state.migrated) {
    for (const source of ['practice_sessions', 'therapy_sessions']) {
      const history = await storage.getItem(source);
      const rows: Record<string, unknown>[] = history ? JSON.parse(history) : [];
      for (const row of rows) {
        if (row.ownerId && row.ownerId !== account.owner) continue;
        const legacyId = String(row.id);
        if (state.records.some(r => r.attempt.legacy?.source === source && r.attempt.legacy.id === legacyId)) continue;
        const practice = source === 'practice_sessions';
        const kind = String(practice ? row.type : row.exerciseType).replace(/s$/, '') as PracticeAttempt['exercise'];
        if (!['sound', 'word', 'sentence', 'mouth', 'voice', 'breathing', 'music'].includes(kind)) continue;
        const createdAt = practice ? Number(row.savedAt) : Date.parse(String(row.date));
        if (!Number.isFinite(createdAt)) continue; // Retain malformed source records for explicit recovery.
        state.records.push({ attempt: {
          schemaVersion: 1, id: newAttemptId(), ownerId: account.owner,
          activity: row.exerciseName === "Let's Talk" ? 'communication' : 'practice', exercise: kind,
          reference: String(row.reference ?? row.exerciseName ?? ''), transcription: String(row.transcription ?? ''),
          language: String(row.language ?? 'unknown'), createdAt,
          durationSeconds: finite(row.duration), completed: practice || row.completed === true,
          measurement: { version: 'legacy-unversioned', kind: 'legacy_unversioned',
            value: finite(practice ? row.pronunciation : row.score), fluencyMeasured: false },
          weakSounds: Array.isArray(row.weak_sounds) ? row.weak_sounds : [],
          legacy: { source, id: legacyId },
        }, retries: 0, nextRetryAt: 0 });
      }
    }
    state.migrated = true;
    await storage.setItem(KEY, JSON.stringify(state));
  }
  account.assertCurrent();
  return state;
}
async function write(account: Account, state: State) {
  account.assertCurrent();
  await accountStorage().setItem(KEY, JSON.stringify(state));
  listeners.forEach(listener => listener());
}

export async function savePracticeAttempt(attempt: PracticeAttempt): Promise<void> {
  const account = captureAccount();
  if (attempt.ownerId !== account.owner) throw new Error('Practice account changed');
  if (attempt.schemaVersion !== 1 || !Number.isFinite(attempt.createdAt)) throw new Error('Invalid practice attempt');
  await serializeAccount(account.owner, async () => {
    const state = await read(account);
    // Attempts are immutable. A retry with the same ID cannot change the result or revive a deletion.
    if (!state.records.some(r => r.attempt.id === attempt.id)) {
      state.records.unshift({ attempt, retries: 0, nextRetryAt: 0 });
      await write(account, state);
    }
  });
  void syncPracticeAttempts().catch(() => undefined);
}

export async function getAttemptHistory(): Promise<AttemptHistory> {
  const account = captureAccount();
  return serializeAccount(account.owner, async () => {
    const state = await read(account);
    return { attempts: state.records.filter(r => !r.deletedAt).map(r => r.attempt).sort((a,b) => b.createdAt-a.createdAt),
      pendingCount: state.records.filter(r => !r.syncedAt).length,
      syncError: state.syncError ?? state.records.find(r => r.syncError)?.syncError ?? null,
      lastRefreshedAt: state.lastRefreshedAt ?? null };
  });
}

export async function deletePracticeAttempt(id: string): Promise<void> {
  const account = captureAccount();
  await serializeAccount(account.owner, async () => {
    const state = await read(account);
    const row = state.records.find(r => r.attempt.id === id);
    if (row && !row.deletedAt) {
      row.deletedAt = Date.now(); row.syncedAt = undefined; row.nextRetryAt = 0;
      await write(account, state); // A tombstone survives process termination and offline deletion.
    }
  });
  void syncPracticeAttempts().catch(() => undefined);
}

async function remoteClient(account: Account) {
  const client = getSupabase();
  if (!client) throw new Error('Practice sync is not configured');
  const { data, error } = await client.auth.getSession();
  account.assertCurrent();
  if (error || data.session?.user.id !== account.owner) throw new Error('Practice session changed');
  return client;
}

async function runSync(account: Account, force: boolean) {
  // Snapshot disk under the lock; network I/O must never block local saves or history.
  const pending = await serializeAccount(account.owner, async () => (await read(account)).records
    .filter(r => !r.syncedAt && (force || r.nextRetryAt <= Date.now()))
    .sort((a,b) => Number(!!b.deletedAt)-Number(!!a.deletedAt)).slice(0, 25));
  for (const pendingRow of pending) {
    account.assertCurrent();
    let failure = false;
    try {
      const client = await remoteClient(account);
      const { error } = await client.rpc('commit_practice_attempt', {
        p_id: pendingRow.attempt.id, p_attempt: pendingRow.attempt,
        p_deleted_at: pendingRow.deletedAt ? new Date(pendingRow.deletedAt).toISOString() : null,
      });
      account.assertCurrent();
      if (error) throw error;
    } catch { account.assertCurrent(); failure = true; }
    await serializeAccount(account.owner, async () => {
      const state = await read(account);
      const row = state.records.find(r => r.attempt.id === pendingRow.attempt.id);
      // A delete queued while upload ran must still be sent; stale completion cannot acknowledge it.
      if (row && row.deletedAt === pendingRow.deletedAt) {
        if (failure) {
          row.retries++; row.nextRetryAt = Date.now() + Math.min(300000, 1000 * 2 ** Math.min(row.retries, 8));
          row.syncError = 'Saved on this device. Sync pending; retry when connected.';
        } else { row.syncedAt = Date.now(); row.syncError = undefined; row.retries = 0; row.nextRetryAt = 0; }
        await write(account, state);
      }
    });
    if (failure) break; // An outage must not trigger one failed network call per retained attempt.
  }
}
export function syncPracticeAttempts(force = false): Promise<void> {
  const account = captureAccount();
  const active = inFlight.get(account.owner);
  if (active?.generation === account.generation) return force ? active.promise.then(() => {
    account.assertCurrent(); return syncPracticeAttempts(true);
  }) : active.promise;
  const promise = runSync(account, force);
  inFlight.set(account.owner, { generation: account.generation, promise });
  void promise.finally(() => { if (inFlight.get(account.owner)?.promise === promise) inFlight.delete(account.owner); }).catch(() => undefined);
  return promise;
}

/** Full paginated metadata refresh includes server tombstones; never erase unsent local work. */
export async function refreshPracticeAttempts(): Promise<AttemptHistory> {
  const account = captureAccount();
  await syncPracticeAttempts();
  try {
    const client = await remoteClient(account);
    const remote: { id: string; user_id: string; attempt: PracticeAttempt; deleted_at: string | null }[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await client.from('practice_attempts').select('id,user_id,attempt,deleted_at')
        .eq('user_id', account.owner).order('id', { ascending: true }).range(offset, offset + 499);
      account.assertCurrent();
      if (error) throw error;
      remote.push(...(data ?? []));
      if ((data?.length ?? 0) < 500) break;
    }
    await serializeAccount(account.owner, async () => {
      const state = await read(account);
      for (const row of remote) {
        if (row.user_id !== account.owner || row.attempt.ownerId !== account.owner || row.attempt.id !== row.id || row.attempt.schemaVersion !== 1) throw new Error('Invalid remote practice owner/schema');
        const local = state.records.find(r => r.attempt.id === row.id);
        if (!local) state.records.push({ attempt: row.attempt, deletedAt: row.deleted_at ? Date.parse(row.deleted_at) : undefined,
          syncedAt: Date.now(), retries: 0, nextRetryAt: 0 });
        else if (row.deleted_at) { local.deletedAt = Date.parse(row.deleted_at); local.syncedAt = Date.now(); local.syncError = undefined; }
      }
      state.lastRefreshedAt = Date.now(); state.syncError = undefined;
      await write(account, state);
    });
  } catch {
    account.assertCurrent();
    await serializeAccount(account.owner, async () => {
      const state = await read(account);
      state.syncError = 'Showing device history. Server history could not be refreshed.';
      await write(account, state);
    });
  }
  return getAttemptHistory();
}

export const practiceAttemptsRepository = { save: savePracticeAttempt, history: getAttemptHistory,
  refresh: refreshPracticeAttempts, sync: syncPracticeAttempts, delete: deletePracticeAttempt };
