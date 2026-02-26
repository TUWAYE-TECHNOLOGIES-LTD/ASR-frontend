import { useState } from 'react';

export function usePracticeSession() {
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const recordAttempt = (attemptScore: number) => {
    setAttempts((prev) => prev + 1);
    setScore((prev) => (prev + attemptScore) / 2);
  };

  const resetSession = () => {
    setScore(0);
    setAttempts(0);
  };

  return { score, attempts, recordAttempt, resetSession };
}
