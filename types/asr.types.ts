export interface ASRResult {
  transcription: string;
  confidence: number;
  duration: number;
}

export interface ASRRequest {
  audioUri: string;
  expectedText?: string;
}

export interface ScoreResult {
  score: number;
  feedback: string;
  level: 'excellent' | 'good' | 'fair' | 'poor';
}
