export const config = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000',
  
  features: {
    enableBreathingExercise: true,
    enableCommunity: true,
    enableTherapistView: true,
  },
  
  audio: {
    maxRecordingDuration: 60, // seconds
    sampleRate: 44100,
  },
};
