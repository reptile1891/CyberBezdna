type Sound = 'shot' | 'hit' | 'hurt' | 'dash' | 'reward' | 'reload' | 'boss' | 'pulse';

const sounds: Record<Sound, [number, number, number, OscillatorType, number]> = {
  shot: [165, 50, 0.075, 'sawtooth', 0.13],
  hit: [280, 100, 0.055, 'triangle', 0.12],
  hurt: [142, 49, 0.20, 'sawtooth', 0.16],
  dash: [90, 300, 0.14, 'triangle', 0.13],
  reward: [330, 660, 0.24, 'sine', 0.19],
  reload: [310, 170, 0.08, 'square', 0.07],
  boss: [82, 45, 0.39, 'sawtooth', 0.17],
  pulse: [510, 100, 0.30, 'triangle', 0.19]
};

export class Audio {
  volume = 0.45;
  private context?: AudioContext;
  private readonly last = new Map<Sound, number>();

  unlock() {
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
    } catch { /* Audio remains optional. */ }
  }

  play(sound: Sound, pitch = 1) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || this.volume <= 0) return;
    const time = ctx.currentTime;
    if (time - (this.last.get(sound) ?? -1) < 0.045) return;
    this.last.set(sound, time);
    const [start, end, duration, waveform, strength] = sounds[sound];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.setValueAtTime(start * pitch, time);
    osc.frequency.exponentialRampToValueAtTime(end * pitch, time + duration);
    gain.gain.setValueAtTime(strength * this.volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(time);
    osc.stop(time + duration);
  }
}
