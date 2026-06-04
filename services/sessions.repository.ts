import type { PracticeSession } from "../utils/sessions";
import {
  getSessions as getLocalSessions,
  saveSession as saveLocalSession,
} from "../utils/sessions";

/**
 * Session persistence layer.
 * Today: AsyncStorage. Tomorrow: Supabase `practice_sessions` table.
 */
export const sessionsRepository = {
  async list(): Promise<PracticeSession[]> {
    return getLocalSessions();
  },

  async save(
    session: Omit<PracticeSession, "id" | "savedAt">,
  ): Promise<void> {
    await saveLocalSession(session);
    // TODO(supabase): upsert into practice_sessions when user is authenticated
  },

  async getLatest(): Promise<PracticeSession | null> {
    const sessions = await getLocalSessions();
    return sessions[0] ?? null;
  },
};
