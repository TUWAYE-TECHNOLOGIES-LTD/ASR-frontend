import { api } from './api';

export const sessionService = {
  async saveSession(sessionData: any) {
    return api.request('/sessions', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });
  },

  async getSessions(userId: string) {
    return api.request(`/sessions/${userId}`);
  },

  async getSessionById(sessionId: string) {
    return api.request(`/sessions/detail/${sessionId}`);
  },
};
