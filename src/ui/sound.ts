/**
 * Plays pre-produced sound effects and voice files from /audio.
 * Missing files fail silently, so the retro works without sound.
 */
export type Sfx =
  | 'alarm'
  | 'ding'
  | 'fanfare'
  | 'hint'
  | 'solved'
  | 'card'
  | 'draw'
  | 'powerup'
  | 'drumroll'
  | 'warning'
  | 'timeup'
  | 'melt'
  | 'reveal'
  | 'applause';

class SoundManager {
  volume = 0.8;
  sfx = true;
  voice = true;
  private voicePlayer: HTMLAudioElement | null = null;
  playingVoice: string | null = null;
  onVoiceChange?: (src: string | null) => void;

  play(name: Sfx) {
    if (!this.sfx) return;
    const a = new Audio(`audio/sfx-${name}.mp3`);
    a.volume = this.volume;
    a.play().catch(() => {});
  }

  playVoice(src: string) {
    this.stopVoice();
    if (!this.voice) return;
    const a = new Audio(src);
    a.volume = this.volume;
    this.voicePlayer = a;
    this.playingVoice = src;
    a.onended = () => this.stopVoice();
    a.onerror = () => this.stopVoice();
    a.play().catch(() => this.stopVoice());
    this.onVoiceChange?.(src);
  }

  stopVoice() {
    if (this.voicePlayer) {
      this.voicePlayer.pause();
      this.voicePlayer = null;
    }
    if (this.playingVoice !== null) {
      this.playingVoice = null;
      this.onVoiceChange?.(null);
    }
  }
}

export const sound = new SoundManager();
