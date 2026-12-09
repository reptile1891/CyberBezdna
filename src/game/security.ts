import type { Point } from './world';

export const WAVE_THRESHOLDS = [27, 53, 78] as const;
const WARNING_TIME = 1.05;

interface Warning {
  roomId: number;
  points: Point[];
  left: number;
}

export interface SecurityCheckpoint {
  score: number;
  sent: number;
  nextNoise: number;
  warning?: Warning;
}

export class Security {
  private threat = 0;
  private sent = 0;
  private nextNoise = 0;
  private warning?: Warning;

  constructor(private readonly warn: (points: readonly Point[], duration: number) => void, private readonly hunt = false) {}

  get score() { return this.threat; }
  get level() { return WAVE_THRESHOLDS.reduce((level, threshold) => level + Number(this.threat >= threshold), 0); }
  warningIn(roomId: number) { return this.warning?.roomId === roomId; }

  add(amount: number) {
    if (amount < 0) this.reduce(-amount);
    else this.threat = Math.min(100, this.threat + amount);
  }

  shot(time: number, loud: boolean) {
    if (time < this.nextNoise) return;
    this.nextNoise = time + 0.26;
    this.add((loud ? 2.8 : 1.6) * (this.hunt ? 2 : 1));
  }

  reduce(amount: number) {
    this.threat = Math.max(0, this.threat - amount);
    if (this.threat < (WAVE_THRESHOLDS[this.sent] ?? Infinity)) this.warning = undefined;
  }

  update(dt: number, roomId: number | undefined, findSpots: () => Point[],
    reinforce: (points: readonly Point[], stage: number) => void) {
    const threshold = WAVE_THRESHOLDS[this.sent];
    if (roomId === undefined || threshold === undefined || this.threat < threshold) {
      this.warning = undefined;
      return;
    }

    if (this.warning?.roomId !== roomId) {
      this.warning = undefined;
      const points = findSpots();
      if (!points.length) return;
      this.warning = { roomId, points, left: WARNING_TIME };
      this.warn(points, WARNING_TIME);
      return;
    }

    this.warning.left -= dt;
    if (this.warning.left > 0) return;
    const points = this.warning.points;
    const stage = this.sent++;
    this.warning = undefined;
    reinforce(points, stage);
  }

  checkpoint(): SecurityCheckpoint {
    const warning = this.warning;
    return {
      score: this.threat, sent: this.sent, nextNoise: this.nextNoise,
      warning: warning && { ...warning, points: warning.points.map(point => ({ ...point })) }
    };
  }

  restore(saved: SecurityCheckpoint) {
    this.threat = saved.score;
    this.sent = saved.sent;
    this.nextNoise = saved.nextNoise;
    if (saved.warning) {
      this.warning = { ...saved.warning, points: saved.warning.points.map(point => ({ ...point })) };
      this.warn(this.warning.points, this.warning.left);
    }
  }
}
