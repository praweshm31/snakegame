const MUTE_STORAGE_KEY = 'viper84_muted_v1';

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, slideToFreq),
        now + durationSec
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  public playTurn(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(170 * jitter, 0.032, 'triangle', 0.035);
  }

  public playEat(combo: number): void {
    const pitchBoost = 1 + Math.min(3, Math.max(0, combo - 1)) * 0.14;
    const jitter = 0.97 + Math.random() * 0.06;
    const base = 440 * pitchBoost * jitter;
    this.playTone(base, 0.065, 'square', 0.065, 0);
    this.playTone(base * 1.498, 0.095, 'square', 0.065, 0.055);
  }

  public playBonus(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.08, 'square', 0.06, idx * 0.055);
    });
  }

  public playLevelUp(): void {
    this.playTone(392, 0.075, 'square', 0.055, 0);
    this.playTone(493.88, 0.075, 'square', 0.055, 0.07);
    this.playTone(587.33, 0.14, 'square', 0.06, 0.14);
  }

  public playStart(): void {
    this.playTone(330, 0.06, 'square', 0.055, 0);
    this.playTone(440, 0.06, 'square', 0.055, 0.055);
    this.playTone(659.25, 0.12, 'square', 0.06, 0.11);
  }

  public playPause(): void {
    this.playTone(320, 0.06, 'triangle', 0.05, 0, 240);
  }

  public playCrash(): void {
    this.playTone(220, 0.18, 'sawtooth', 0.085, 0, 72);
    this.playTone(138, 0.26, 'square', 0.07, 0.11, 48);
  }
}

export const retroAudio = new RetroAudioEngine();
