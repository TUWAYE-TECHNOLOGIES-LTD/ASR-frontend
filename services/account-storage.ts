import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/auth.store';

/** A captured identity prevents an asynchronous operation changing owners mid-flight. */
export function captureAccount() {
  const state = useAuthStore.getState();
  const owner = state.user?.id;
  const generation = state.generation;
  if (!owner || !state.isAuthenticated) throw new Error('Please sign in first.');
  const assertCurrent = () => {
    const current = useAuthStore.getState();
    if (current.user?.id !== owner || current.generation !== generation || !current.isAuthenticated) {
      throw new Error('Account changed. Please retry from the current account.');
    }
  };
  return { owner, generation, assertCurrent };
}

export function accountKey(key: string, owner: string): string {
  return `tuwaye:account:v2:${encodeURIComponent(owner)}:${key}`;
}

/** Legacy unowned keys are deliberately left untouched and never adopted by a login. */
export function accountStorage() {
  const account = captureAccount();
  return {
    ...account,
    async getItem(key: string) {
      account.assertCurrent();
      const result = await AsyncStorage.getItem(accountKey(key, account.owner));
      account.assertCurrent();
      return result;
    },
    async setItem(key: string, value: string) {
      account.assertCurrent();
      await AsyncStorage.setItem(accountKey(key, account.owner), value);
      account.assertCurrent();
    },
    async removeItem(key: string) {
      account.assertCurrent();
      await AsyncStorage.removeItem(accountKey(key, account.owner));
      account.assertCurrent();
    },
  };
}

const queues = new Map<string, Promise<unknown>>();

/** Serialize read/modify/write within an account; a rejected operation cannot poison the queue. */
export function serializeAccount<T>(owner: string, operation: () => Promise<T>): Promise<T> {
  const previous = queues.get(owner) ?? Promise.resolve();
  const pending = previous.catch(() => undefined).then(operation);
  queues.set(owner, pending);
  void pending.finally(() => { if (queues.get(owner) === pending) queues.delete(owner); }).catch(() => undefined);
  return pending;
}
