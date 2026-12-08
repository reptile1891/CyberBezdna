export type Site = readonly [x: number, y: number];
export type Rect = readonly [x: number, y: number, width: number, height: number];
export type Surface = 'hall' | 'work' | 'grate' | 'edge' | 'apron' | 'track' | 'wet';
export type Floor = readonly [...Rect, Surface];
export type Mass = readonly [...Rect, frame: string | 'wall' | 'cover' | 'void'];
export type Lamp = readonly [...Site, color: 0 | 1, scale?: number];
export type Trace = readonly [...Site, frame: string, width: number, height?: number];
export type LootSite = 'cache' | 'tech' | 'med' | 'relay' | 'service' | 'event';
export type Blueprint = {
  id: string;
  name: string;
  size: Site;
  floor: readonly Floor[];
  mass: readonly Mass[];
  spawn: readonly Site[];
  loot: Readonly<Record<LootSite, Site>>;
  lights: readonly Lamp[];
  traces?: readonly Trace[];
  sign: Site;
};

// The order here is also the save format. Add variants with a new id.
export const sites = (cache: Site, tech: Site, med: Site, relay: Site, service: Site, event: Site) =>
  ({ cache, tech, med, relay, service, event });
