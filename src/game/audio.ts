import encounters from '../audio/encounters.mp3';
import type { BiomeId } from './biomes';
import cues from '../audio/cues.json';
import effectsUrl from '../audio/effects.mp3';
import menu from '../../docs/music/audio-engine/main-menu.mp3';
import metro from '../../docs/music/audio-engine/dead-transit.mp3';
import slums from '../../docs/music/audio-engine/neon-slums.mp3';
import iron from '../audio/soundtrack/iron-depths.mp3';
import rot from '../audio/soundtrack/green-rot.mp3';
import data from '../audio/soundtrack/data-necropolis.mp3';
import zero from '../audio/soundtrack/zero-level.mp3';
import boss from '../audio/soundtrack/bosses.mp3';
import finalBoss from '../audio/soundtrack/final-boss.mp3';
import safe from '../audio/amb-safe.mp3';
import tunnel from '../audio/amb-tunnel.mp3';
import platform from '../audio/amb-platform.mp3';
import foundry from '../audio/amb-foundry.mp3';
import danger from '../audio/amb-danger.mp3';
import rotAir from '../audio/amb-rot.mp3';
import dataAir from '../audio/amb-data.mp3';
import zeroAir from '../audio/amb-zero.mp3';
import slumAir from '../audio/amb-slums.mp3';
import titleStation from '../audio/amb-title.mp3';
import type { Point } from './world';

export type Sound = keyof typeof cues;
export type Music = keyof typeof musicTracks;
export type Ambience = 'safe' | 'tunnel' | 'platform' | 'danger' | 'foundry' | 'rot-air' | 'data-air' | 'zero-air' | 'slum-air' | 'title-station';
type Track = Music | Ambience;
type Bus = 'music' | 'ambience' | 'sfx';

export interface Mix { music: number; ambience: number; sfx: number }

const musicTracks = { menu, metro, slums, iron, rot, data, zero, boss, 'final-boss': finalBoss };
const urls: Record<Track, string> = { ...musicTracks, safe, tunnel, platform, danger, foundry, 'slum-air': slumAir, 'rot-air': rotAir, 'data-air': dataAir, 'zero-air': zeroAir, 'title-station': titleStation };
export const DEFAULT_MIX: Mix = { music: .50, ambience: .55, sfx: .60 };
const VOICE_LIMIT = 12;
const pitchedEffects = new Set<Sound>(['hit-chassis', 'hit-flesh', 'hit-phase', 'armor-chip', 'wall',
  'enemy-carbine', 'enemy-shotgun', 'enemy-turret', 'enemy-lunge', 'enemy-rotor', 'swap-weapon']);
const pitchVariants = [1, .94, 1.07, .97, 1.04];

interface Loop {
  track: Track;
  source: AudioBufferSourceNode;
  envelope: GainNode;
  started: number;
  fade: number;
  stopsAt?: number;
}

interface Layer {
  wanted?: Track;
  pending?: Track;
  current?: Loop;
  fading?: Loop;
}

export class Audio {
  private context?: AudioContext;
  private buses?: Record<Bus, GainNode>;
  private mix = { ...DEFAULT_MIX };
  private hidden = document.hidden;
  private ducked = false;
  private cinematic = false;
  private origin?: number;
  private scoreTrack?: Track;
  private listener?: Point;
  private sheltered = false;
  private accentVoice?: AudioBufferSourceNode;
  private readonly music: Layer = { wanted: 'menu' };
  private readonly ambience: Layer = { wanted: 'title-station' };
  private bank?: AudioBuffer;
  private entrances?: AudioBuffer;
  private readonly cached = new Map<Track, AudioBuffer>();
  private readonly loading = new Map<Track, Promise<AudioBuffer | undefined>>();
  private readonly voices = new Map<AudioBufferSourceNode, number>();
  private readonly last = new Map<Sound, number>();
  private readonly pitches = new Map<Sound, number>();

  unlock() {
    if (this.hidden) return;
    if (!this.context) {
      const Context = window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      try {
        this.context = new Context();
      } catch {
        return;
      }
      const ctx = this.context;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 14;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;
      compressor.connect(ctx.destination);
      this.buses = { music: ctx.createGain(), ambience: ctx.createGain(), sfx: ctx.createGain() };
      for (const bus of Object.values(this.buses)) bus.connect(compressor);
      this.applyMix(0);
      void this.decode(encounters).then(buffer => { this.entrances = buffer; });
      void this.decode(effectsUrl).then(buffer => { this.bank = buffer; });
    }
    const ctx = this.context;
    if (ctx.state !== 'running') {
      void ctx.resume().then(() => this.sync()).catch(() => undefined);
    } else {
      this.sync();
    }
  }

  setHidden(hidden: boolean) {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    const ctx = this.context;
    if (!ctx) return;
    if (hidden) {
      // Short effects from before tab suspension should not fire on return.
      for (const voice of this.voices.keys()) voice.stop();
      void ctx.suspend().catch(() => undefined);
    } else {
      void ctx.resume().then(() => this.sync()).catch(() => undefined);
    }
  }

  setMix(mix: Mix) {
    this.mix = { music: mix.music, ambience: mix.ambience, sfx: mix.sfx };
    this.applyMix(.045);
  }

  setPaused(paused: boolean) {
    if (paused === this.ducked) return;
    this.ducked = paused;
    this.applyMix(.12);
  }

  setCinematic(active: boolean) {
    if (active === this.cinematic) return;
    this.cinematic = active;
    if (active) {
      this.stopLayer(this.music);
      this.stopLayer(this.ambience);
      this.accentVoice?.stop();
      this.accentVoice?.disconnect();
      this.accentVoice = undefined;
    } else this.sync();
  }

  hearFrom(point?: Point) { this.listener = point; }

  scene(music?: Music, ambience: Ambience | undefined = music === 'menu' ? 'title-station' : undefined, sheltered = false) {
    if (sheltered !== this.sheltered) {
      this.sheltered = sheltered;
      this.applyMix(.38);
    }
    if (music === this.music.wanted && ambience === this.ambience.wanted) return;
    this.music.wanted = music;
    this.ambience.wanted = ambience;
    this.sync();
  }

  play(sound: Sound, rate = 1, volume = 1) {
    this.cue(sound, rate, 'sfx', volume);
  }

  at(sound: Sound, point: Point, rate = 1, distant = false) {
    const listener = this.listener;
    if (!listener) return;
    const dx = point.x - listener.x;
    const distance = Math.hypot(dx, point.y - listener.y);
    const aimedReport = sound === 'sniper-shot' || sound === 'warden-laser' || sound === 'mill-laser' || sound === 'zero-ray' || sound === 'chorus-beam';
    const reach = distant ? 420 : aimedReport ? 460 : 315;
    if (distance > reach) return;
    const loss = 1 - distance / reach;
    const volume = (distant ? .52 : 1) * loss * loss;
    this.cue(sound, rate, distant ? 'ambience' : 'sfx', volume, Math.max(-.84, Math.min(.84, dx / (aimedReport ? 110 : 175))));
  }

  encounter(biome: BiomeId) {
    const ctx = this.context;
    if (!ctx || !this.entrances || !this.buses || !this.mix.music || this.hidden || this.cinematic || ctx.state !== 'running') return;
    const slot = { metro: 0, slums: 1, iron: 2, rot: 3, data: 4, zero: 5 }[biome];
    const cue = ctx.createBufferSource();
    cue.buffer = this.entrances;
    cue.connect(this.buses.music);
    this.accentVoice?.stop();
    this.accentVoice?.disconnect();
    this.stopLayer(this.music);
    this.accentVoice = cue;
    cue.onended = () => {
      cue.disconnect();
      if (this.accentVoice === cue) {
        this.accentVoice = undefined;
        this.sync();
      }
    };
    cue.start(ctx.currentTime, slot * 2.4, 2.37);
  }

  score(sound: Extract<Sound, `score-${string}`>) {
    if (this.cinematic) return;
    const accent = this.cue(sound, 1, 'music');
    if (!accent) return;
    this.accentVoice?.stop();
    this.accentVoice?.disconnect();
    this.accentVoice = accent;
    this.stopLayer(this.music);
  }

  private cue(sound: Sound, rate: number, bus: Bus, volume = 1, pan = 0) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || this.hidden || !this.bank || !this.buses || this.mix[bus] <= 0 || volume < .028) return;
    const [offset, duration, gap, priority] = cues[sound];
    const now = ctx.currentTime;
    if (now - (this.last.get(sound) ?? -Infinity) < gap) return;
    const incoming = priority * (.66 + volume * .34);
    if (this.voices.size >= VOICE_LIMIT) {
      let weakest: AudioBufferSourceNode | undefined;
      let rank = incoming;
      for (const [voice, value] of this.voices) {
        if (value >= rank) continue;
        weakest = voice;
        rank = value;
      }
      if (!weakest) return;
      weakest.stop();
      this.voices.delete(weakest);
    }
    this.last.set(sound, now);
    const voice = ctx.createBufferSource();
    voice.buffer = this.bank;
    if (pitchedEffects.has(sound)) {
      const variant = this.pitches.get(sound) ?? 0;
      this.pitches.set(sound, (variant + 1) % pitchVariants.length);
      rate *= pitchVariants[variant];
    }
    voice.playbackRate.value = rate;
    const gain = volume === 1 ? undefined : ctx.createGain();
    const stereo = pan && typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : undefined;
    if (gain) {
      gain.gain.value = volume;
      voice.connect(gain);
    }
    if (stereo) {
      stereo.pan.value = pan;
      (gain ?? voice).connect(stereo);
    }
    (stereo ?? gain ?? voice).connect(this.buses[bus]);
    this.voices.set(voice, incoming);
    voice.onended = () => {
      voice.disconnect();
      gain?.disconnect();
      stereo?.disconnect();
      this.voices.delete(voice);
      if (this.accentVoice === voice) {
        this.accentVoice = undefined;
        this.sync();
      }
    };
    voice.start(now, offset, duration);
    return voice;
  }

  private applyMix(fade: number) {
    if (!this.context || !this.buses) return;
    const levels = { music: this.mix.music * .68 * (this.ducked ? .54 : 1) * (this.sheltered ? .64 : 1),
      ambience: this.mix.ambience * .61 * (this.ducked ? .48 : 1), sfx: this.mix.sfx * .88 };
    const now = this.context.currentTime;
    for (const bus of ['music', 'ambience', 'sfx'] as const) {
      const gain = this.buses[bus].gain;
      gain.cancelScheduledValues(now);
      if (fade) gain.setTargetAtTime(levels[bus], now, fade);
      else gain.setValueAtTime(levels[bus], now);
    }
  }

  private async decode(url: string) {
    try {
      const response = await fetch(url);
      if (response.ok) return await this.context?.decodeAudioData(await response.arrayBuffer());
    } catch { /* Missing audio leaves the rest of the game available. */ }
  }

  private load(track: Track, bus: 'music' | 'ambience') {
    const buffer = this.cached.get(track);
    if (buffer) {
      this.cached.delete(track);
      this.cached.set(track, buffer);
      return Promise.resolve(buffer);
    }
    const pending = this.loading.get(track);
    if (pending) return pending;
    const promise = this.decode(urls[track]).then(loaded => {
      this.loading.delete(track);
      if (loaded) {
        this.cached.set(track, loaded);
        // Keep the current field/boss pair available without retaining every long stereo buffer.
        const keys = [...this.cached.keys()].filter(key => (key in musicTracks) === (bus === 'music'));
        if (keys.length > 2) this.cached.delete(keys[0]);
      }
      return loaded;
    });
    this.loading.set(track, promise);
    return promise;
  }

  private sync() {
    if (this.cinematic || this.hidden || this.context?.state !== 'running') return;
    if (!this.accentVoice) this.syncLayer(this.music, 'music');
    this.syncLayer(this.ambience, 'ambience');
  }

  private stopLayer(layer: Layer) {
    for (const loop of [layer.current, layer.fading]) {
      loop?.source.stop();
      loop?.source.disconnect();
    }
    layer.current = layer.fading = undefined;
  }

  private syncLayer(layer: Layer, bus: 'music' | 'ambience') {
    const track = layer.wanted;
    if (layer.current?.track === track) return;
    if (!track) {
      this.crossfade(layer, bus);
      return;
    }
    // Keep the current music playing while the replacement is still being decoded.
    if (layer.pending === track) return;
    layer.pending = track;
    void this.load(track, bus).then(buffer => {
      if (layer.pending === track) layer.pending = undefined;
      if (buffer && layer.wanted === track && layer.current?.track !== track && !this.cinematic && !this.hidden &&
          (bus !== 'music' || !this.accentVoice) && this.context?.state === 'running') {
        this.crossfade(layer, bus, track, buffer);
      }
    });
  }

  private crossfade(layer: Layer, bus: 'music' | 'ambience', track?: Track, buffer?: AudioBuffer) {
    const ctx = this.context!;
    const now = ctx.currentTime;
    const music = bus === 'music';
    const fade = music ? .28 : 1.13;
    const outgoing = layer.current;
    layer.current = undefined;
    if (outgoing && outgoing.started > now) {
      // The next loop was queued behind a fade. Its replacement can use the same gap.
      outgoing.source.stop(now);
    } else if (outgoing) {
      layer.fading?.source.stop(now);
      layer.fading = outgoing;
      outgoing.stopsAt = now + (music ? .18 : fade);
      const gain = outgoing.envelope.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.min(1, (now - outgoing.started) / outgoing.fade), now);
      gain.linearRampToValueAtTime(0, outgoing.stopsAt);
      outgoing.source.stop(outgoing.stopsAt);
    }
    if (!track || !buffer) return;
    const start = music ? Math.max(now, layer.fading?.stopsAt ?? now) : now;
    const source = ctx.createBufferSource();
    const envelope = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(envelope).connect(this.buses![bus]);
    const incoming: Loop = { track, source, envelope, started: start, fade };
    layer.current = incoming;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(1, start + fade);
    source.onended = () => {
      envelope.disconnect();
      source.disconnect();
      if (layer.fading === incoming) layer.fading = undefined;
    };
    if (music && track !== this.scoreTrack) {
      this.scoreTrack = track;
      this.origin = start;
    }
    const offset = music ? (start - this.origin!) % buffer.duration : 0;
    source.start(start, offset);
  }
}
