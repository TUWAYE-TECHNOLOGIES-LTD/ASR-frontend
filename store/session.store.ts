// Using simple state management - can be replaced with Zustand
let sessionState = {
  currentSession: null,
  score: 0,
  attempts: 0,
};

export const sessionStore = {
  getState: () => sessionState,
  
  startSession: (sessionData: any) => {
    sessionState = { ...sessionState, currentSession: sessionData, score: 0, attempts: 0 };
  },
  
  updateScore: (score: number) => {
    sessionState = { ...sessionState, score };
  },
  
  incrementAttempts: () => {
    sessionState = { ...sessionState, attempts: sessionState.attempts + 1 };
  },
  
  endSession: () => {
    sessionState = { currentSession: null, score: 0, attempts: 0 };
  },
};
