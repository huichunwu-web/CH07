// Clean Web Audio API synthesizer for subtle, responsive educational UI sound effects

const MUTE_STORAGE_KEY = 'food-safety-ch07-muted-v1';

class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem(MUTE_STORAGE_KEY);
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.08,
    delay: number = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Subtle UI tap for tabs, navigation, and option selection */
  public playClick(): void {
    this.playTone(540, 0.045, 'sine', 0.05, 0, 420);
  }

  /** Crisp flashcard flip swoop */
  public playFlip(): void {
    this.playTone(340, 0.09, 'triangle', 0.06, 0, 580);
  }

  /** Warm ascending chime when marking mastered or optimal choice */
  public playCorrect(): void {
    this.playTone(523.25, 0.11, 'sine', 0.08, 0); // C5
    this.playTone(659.25, 0.16, 'sine', 0.08, 0.07); // E5
  }

  /** Gentle reminder tone when marking for review */
  public playReview(): void {
    this.playTone(440, 0.08, 'triangle', 0.06, 0);
    this.playTone(392, 0.11, 'triangle', 0.05, 0.07);
  }

  /** Soft low tone for non-optimal choice */
  public playWrong(): void {
    this.playTone(260, 0.14, 'triangle', 0.07, 0, 200);
  }

  /** Celebratory chord arpeggio for finishing quiz or exporting PDF */
  public playSuccess(): void {
    this.playTone(523.25, 0.12, 'sine', 0.07, 0); // C5
    this.playTone(659.25, 0.12, 'sine', 0.07, 0.08); // E5
    this.playTone(783.99, 0.22, 'sine', 0.08, 0.16); // G5
  }
}

export const soundFX = new SoundEffectsEngine();
