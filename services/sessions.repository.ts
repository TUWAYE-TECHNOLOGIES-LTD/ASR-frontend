import type { PracticeSession } from "../utils/sessions";
import {
  getSessions as getLocalSessions,
  saveSession as saveLocalSession,
} from "../utils/sessions";
import { refreshPracticeAttempts } from './practice-attempts.repository';

/**
 * Session persistence layer.
 * Compatibility facade over the durable, owner-bound practice attempt repository.
 */
export const sessionsRepository = {
  async list(): Promise<PracticeSession[]> {
    await refreshPracticeAttempts();
    return getLocalSessions();
  },

  async save(
    session: Omit<PracticeSession, "id" | "savedAt">,
  ): Promise<void> {
    await saveLocalSession(session);
  },

  async getLatest(): Promise<PracticeSession | null> {
    await refreshPracticeAttempts();
    const sessions = await getLocalSessions();
    return sessions[0] ?? null;
  },
};
