export const scoreUtils = {
  calculateAccuracy(transcription: string, expected: string): number {
    const trans = transcription.toLowerCase().trim();
    const exp = expected.toLowerCase().trim();
    
    if (trans === exp) return 100;
    
    // Simple word-based comparison
    const transWords = trans.split(' ');
    const expWords = exp.split(' ');
    
    let matches = 0;
    const maxLength = Math.max(transWords.length, expWords.length);
    
    for (let i = 0; i < Math.min(transWords.length, expWords.length); i++) {
      if (transWords[i] === expWords[i]) matches++;
    }
    
    return Math.round((matches / maxLength) * 100);
  },

  getScoreLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    return 'poor';
  },
};
