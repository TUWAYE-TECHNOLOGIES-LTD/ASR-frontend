import { api } from './api';

export const asrService = {
  async uploadAudio(audioUri: string) {
    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/m4a',
      name: 'recording.m4a',
    } as any);

    const response = await fetch(`${api.baseURL}/asr/transcribe`, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to transcribe audio');
    }

    return response.json();
  },

  async getScore(transcription: string, expected: string) {
    return api.request('/asr/score', {
      method: 'POST',
      body: JSON.stringify({ transcription, expected }),
    });
  },
};
