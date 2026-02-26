import { api } from './api';

export const authService = {
  async login(email: string, password: string) {
    return api.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async signup(email: string, password: string, name: string) {
    return api.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  },

  async refreshToken(token: string) {
    return api.request('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },
};
