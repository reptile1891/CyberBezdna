import cues from '../audio/cues.json';
import effectsUrl from '../audio/effects.mp3';
import menu from '../audio/music-menu.mp3';
import explore from '../audio/music-explore.mp3';
import combat from '../audio/music-combat.mp3';
import boss from '../audio/music-boss.mp3';
import safe from '../audio/amb-safe.mp3';
import tunnel from '../audio/amb-tunnel.mp3';
import platform from '../audio/amb-platform.mp3';
import foundry from '../audio/amb-foundry.mp3';
import danger from '../audio/amb-danger.mp3';

import rotExplore from '../audio/music-rot-explore.mp3';
import rotCombat from '../audio/music-rot-combat.mp3';
import rotBoss from '../audio/music-rot-boss.mp3';
import rotAir from '../audio/amb-rot.mp3';

import dataExplore from '../audio/music-data-explore.mp3';
import dataCombat from '../audio/music-data-combat.mp3';
import dataBoss from '../audio/music-data-boss.mp3';
import dataAir from '../audio/amb-data.mp3';

import zeroExplore from '../audio/music-zero-explore.mp3';
import zeroCombat from '../audio/music-zero-combat.mp3';
import zeroBoss from '../audio/music-zero-boss.mp3';
import zeroAir from '../audio/amb-zero.mp3';

export type Sound = keyof typeof cues;
type Music = keyof typeof musicTracks;
type Ambience = 'safe' | 'tunnel' | 'platform' | 'danger' | 'foundry' | 'rot-air' | 'data-air' | 'zero-air';
type Track = Music | Ambience;
type Bus = 'music' | 'ambience' | 'sfx';

export interface Mix { music: number; ambience: number; sfx: number }

const musicTracks = { menu, explore, combat, boss, 'rot-explore': rotExplore, 'rot-combat': rotCombat, 'rot-boss': rotBoss, 'data-explore': dataExplore, 'data-combat': dataCombat, 'data-boss': dataBoss, 'zero-explore': zeroExplore, 'zero-combat': zeroCombat, 'zero-boss': zeroBoss };
const urls: Record<Track, string> = { ...musicTracks, safe, tunnel, platform, danger, foundry, 'rot-air': rotAir, 'data-air': dataAir, 'zero-air': zeroAir };
export const DEFAULT_MIX: Mix = { music: .50, ambience: .55, sfx: .60 };
const VOICE_LIMIT = 12;

interface Loop {
  track: Track;
  source: AudioBufferSourceNode;
  envelope: GainNode;
  started: number;
  fade: number;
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
  private origin?: number;
  private readonly music: Layer = { wanted: 'menu' };
  private readonly ambience: Layer = {};
  private bank?: AudioBuffer;
  private readonly cached = new Map<Track, AudioBuffer>();
  private readonly loading = new Map<Track, Promise<AudioBuffer | undefined>>();
  private readonly voices = new Map<AudioBufferSourceNode, number>();
  private readonly last = new Map<Sound, number>();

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

  scene(music?: Music, ambience?: Ambience) {
    if (music === this.music.wanted && ambience === this.ambience.wanted) return;
    this.music.wanted = music;
    this.ambience.wanted = ambience;
    this.sync();
  }

  play(sound: Sound, rate = 1) {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running' || this.hidden || !this.bank || !this.buses || this.mix.sfx <= 0) return;
    const [offset, duration, gap, priority] = cues[sound];
    const now = ctx.currentTime;
    if (now - (this.last.get(sound) ?? -Infinity) < gap) return;
    if (this.voices.size >= VOICE_LIMIT) {
      let weakest: AudioBufferSourceNode | undefined;
      let rank = priority;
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
    voice.playbackRate.value = rate;
    voice.connect(this.buses.sfx);
    this.voices.set(voice, priority);
    voice.onended = () => {
      voice.disconnect();
      this.voices.delete(voice);
    };
    voice.start(now, offset, duration);
  }

  private applyMix(fade: number) {
    if (!this.context || !this.buses) return;
    const levels = { music: this.mix.music * .68 * (this.ducked ? .54 : 1),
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
        // Keep only two decoded tracks per layer. The browser still caches the compressed files.
        const keys = [...this.cached.keys()].filter(key => (key in musicTracks) === (bus === 'music'));
        if (keys.length > 2) this.cached.delete(keys[0]);
      }
      return loaded;
    });
    this.loading.set(track, promise);
    return promise;
  }

  private sync() {
    if (this.hidden || this.context?.state !== 'running') return;
    this.syncLayer(this.music, 'music');
    this.syncLayer(this.ambience, 'ambience');
  }

  private syncLayer(layer: Layer, bus: 'music' | 'ambience') {
    const track = layer.wanted;
    if (layer.current?.track === track) return;
    if (!track) {
      this.crossfade(layer, bus);
      return;
    }
    if (layer.pending === track) return;
    layer.pending = track;
    void this.load(track, bus).then(buffer => {
      if (layer.pending === track) layer.pending = undefined;
      if (buffer && layer.wanted === track && layer.current?.track !== track && !this.hidden && this.context?.state === 'running') {
        this.crossfade(layer, bus, track, buffer);
      }
    });
  }

  private crossfade(layer: Layer, bus: 'music' | 'ambience', track?: Track, buffer?: AudioBuffer) {
    const ctx = this.context!;
    const now = ctx.currentTime;
    const fade = bus === 'music' ? 1.65 : 1.13;
    const outgoing = layer.current;
    layer.current = undefined;
    if (outgoing) {
      layer.fading?.source.stop(now);
      layer.fading = outgoing;
      const gain = outgoing.envelope.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.min(1, (now - outgoing.started) / outgoing.fade), now);
      gain.linearRampToValueAtTime(0, now + fade);
      outgoing.source.stop(now + fade);
    }
    if (!track || !buffer) return;
    const source = ctx.createBufferSource();
    const envelope = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(envelope).connect(this.buses![bus]);
    const incoming: Loop = { track, source, envelope, started: now, fade };
    layer.current = incoming;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(1, now + fade);
    source.onended = () => {
      envelope.disconnect();
      source.disconnect();
      if (layer.fading === incoming) layer.fading = undefined;
    };
    if (bus === 'music') this.origin ??= now;
    const offset = bus === 'music' ? (now - this.origin!) % buffer.duration : 0;
    source.start(now, offset);
  }
}
