let currentRecorder: (() => Promise<unknown>) | null = null;
export function registerActiveRecorder(stop: () => Promise<unknown>) {
  currentRecorder = stop;
  return () => { if (currentRecorder === stop) currentRecorder = null; };
}
export async function stopActiveRecorder() { await currentRecorder?.(); }
