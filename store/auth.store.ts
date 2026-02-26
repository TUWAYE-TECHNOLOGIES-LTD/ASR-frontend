// Using simple state management - can be replaced with Zustand
let authState = {
  user: null,
  token: null,
  isAuthenticated: false,
};

export const authStore = {
  getState: () => authState,
  
  setUser: (user: any) => {
    authState = { ...authState, user, isAuthenticated: true };
  },
  
  setToken: (token: string) => {
    authState = { ...authState, token };
  },
  
  logout: () => {
    authState = { user: null, token: null, isAuthenticated: false };
  },
};
