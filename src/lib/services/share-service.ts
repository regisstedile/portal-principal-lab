// src/lib/services/share-service.ts

export interface ShareableTrack {
  name: string;
  genre: string;
  vibe: string;
  bpm: string;
  duration: number;
  audioUrl: string;
  timestamp: number;
  userId?: string;
}

export type ShareFormat = 'json' | 'text' | 'link';

export class ShareService {
  static async generateShareLink(track: ShareableTrack): Promise<string> {
    // In a real app, this would call your backend service to store the track
    // and return a unique shareable URL
    const trackData = JSON.stringify({
      ...track,
      audioUrl: undefined, // Don't share the audio URL directly
      timestamp: Date.now()
    });
    
    // Encode the data to make it URL-safe
    const encodedData = encodeURIComponent(btoa(trackData));
    
    // This would be your actual sharing endpoint
    return `${window.location.origin}/shared-track?data=${encodedData}`;
  }

  static async copyShareLink(link: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(link);
      return true;
    } catch (error) {
      console.error('Failed to copy link to clipboard:', error);
      return false;
    }
  }

  static async shareTrack(track: ShareableTrack, format: ShareFormat = 'link'): Promise<string> {
    switch (format) {
      case 'text':
        return this.getTextFormat(track);
      case 'json':
        return JSON.stringify(track, null, 2);
      case 'link':
      default:
        return this.generateShareLink(track);
    }
  }

  static getTextFormat(track: ShareableTrack): string {
    return `🎵 ${track.name}
    
Gênero: ${track.genre}
Vibe: ${track.vibe}
BPM: ${track.bpm}
Duração: ${track.duration}s

Gerado em: ${new Date(track.timestamp).toLocaleString('pt-BR')}
    
Ouça em: ${window.location.origin}`;
  }

  static async handleSocialShare(track: ShareableTrack): Promise<boolean> {
    if (!navigator.share) {
      // Fallback to clipboard if Web Share API is not supported
      const link = await this.generateShareLink(track);
      return this.copyShareLink(link);
    }

    try {
      const shareData = {
        title: `Confira esta música: ${track.name}`,
        text: `Acabei de criar esta música usando o Music Generator: ${track.name}`,
        url: await this.generateShareLink(track),
      };

      await navigator.share(shareData);
      return true;
    } catch (error) {
      console.error('Error sharing:', error);
      return false;
    }
  }
}