export const audioUtils = {
  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  },

  getFileExtension(uri: string): string {
    return uri.split('.').pop() || '';
  },

  isValidAudioFile(uri: string): boolean {
    const validExtensions = ['mp3', 'm4a', 'wav', 'aac'];
    const ext = this.getFileExtension(uri).toLowerCase();
    return validExtensions.includes(ext);
  },
};
