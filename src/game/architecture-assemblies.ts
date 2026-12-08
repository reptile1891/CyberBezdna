import type Phaser from 'phaser';
import type { BiomeId } from './biomes';
import type { Mass } from './data/rooms/blueprint';
import { TILE } from './world';

type Module = {
  width: number;
  height: number;
  pitch?: number;
  heel?: number;
  double?: boolean;
  companion?: string;
};

// Sizes in world units. The bench and turnstiles match their counterparts in «Глубина».
const modules: Record<string, Module> = {
  'station-bench': { width: 47, height: 25 },
  'station-power': { width: 32, height: 32, pitch: 34, double: true },
  'station-gates': { width: 47, height: 23, pitch: 50, companion: 'station-barrier' },
  'station-ticket': { width: 32, height: 32, pitch: 34 },
  'station-barrier': { width: 32, height: 23, pitch: 32 },
  'station-partition': { width: 16, height: 22, pitch: 16 },
  'clinic-screen': { width: 16, height: 24, pitch: 16, companion: 'clinic-trolley' },
  'clinic-storage': { width: 29, height: 32, pitch: 30, double: true },
  'clinic-trolley': { width: 26, height: 21 },
  'metro-surgery': { width: 56, height: 47, companion: 'clinic-trolley' },
  'metro-counter': { width: 56, height: 39 },
  'metro-lift': { width: 54, height: 42 },
  'metro-transformer': { width: 43, height: 43, pitch: 50, companion: 'station-power' },
  'metro-gate': { width: 60, height: 49, companion: 'station-ticket' },
  'metro-pallet': { width: 32, height: 28, pitch: 35, double: true },
  'depot-carriage': { width: 88, height: 46 },
  'slum-apartments': { width: 65, height: 56, heel: 2 },
  'slum-tenement': { width: 76, height: 70, heel: 2 },
  'slum-stall': { width: 64, height: 44 },
  'slum-bar-front': { width: 70, height: 48, heel: 2 },
  'iron-press': { width: 58, height: 53 },
  'iron-arm': { width: 57, height: 49 },
  'iron-reactor': { width: 72, height: 60 },
  'foundry-turbine': { width: 85, height: 54 },
  'rot-incubators': { width: 52, height: 43, pitch: 54 },
  'rot-vat-wall': { width: 79, height: 52 },
  'rot-bench': { width: 47, height: 41 },
  'rot-nest': { width: 67, height: 55 },
  'data-rack-tall': { width: 17, height: 37, pitch: 18, double: true },
  'data-rack-short': { width: 17, height: 37 },
  'data-hologram': { width: 46, height: 45, pitch: 49 },
  'data-mainframe': { width: 62, height: 48 },
  'data-chiller': { width: 66, height: 45 },
  'zero-broken-ring': { width: 88, height: 65 },
  'zero-altar': { width: 63, height: 49 },
  'zero-buttress': { width: 52, height: 44 },
  'zero-columns': { width: 19, height: 39, pitch: 26 },
  'zero-pillars': { width: 47, height: 42 }
};

export function contains([x, y, width, height]: Mass, px: number, py: number) {
  return px >= x && px < x + width && py >= y && py < y + height;
}

type Place = (frame: string, x: number, y: number, depth: number) => Phaser.GameObjects.Image;

export function furnishMass([x, y, width, height, style]: Mass, biome: BiomeId, place: Place) {
  const frame = style === 'data-racks' ? 'data-rack-tall' : style;
  const module = modules[frame];
  if (!module) return;
  const wide = width * TILE, deep = height * TILE;

  const prop = (name: string, px: number, foot: number, availableWidth: number, availableHeight: number) => {
    const size = modules[name];
    const sprite = place(name, px, foot, 4.5).setOrigin(.5, 1);
    // Keep the frame aspect. Narrow one-tile bays can use the same prop at a smaller scale.
    return sprite.setScale(Math.min(size.width / sprite.width, size.height / sprite.height,
      availableWidth / sprite.width, availableHeight / sprite.height));
  };

  const count = module.pitch ? Math.max(1, Math.floor(wide / module.pitch)) : 1;
  const rows = module.double && height >= 3 ? 2 : 1;
  const aisle = wide / count;
  if (module.heel !== undefined) {
    // The pilasters sit on the block's street edge and tuck under the facade.
    const foot = y + height - .5 - module.heel / TILE;
    const left = place('slum-pilaster', x - .12, foot, 4.3).setOrigin(.5, 1);
    left.setScale(.5);
    const right = place('slum-pilaster', x + width - .88, foot, 4.3).setOrigin(.5, 1);
    right.setScale(.5).setFlipX(true);
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < count; column++) {
      const px = x - .5 + (column + .5) * aisle / TILE;
      const foot = y + height - .5 - ((module.heel ?? 5) + (rows - 1 - row) * 19) / TILE;
      const name = style === 'data-racks' && (column + row) % 2 ? 'data-rack-short' : frame;
      prop(name, px, foot, aisle - 2, deep + 7);
    }
  }

  if (module.companion && rows === 1 && height >= 2 && deep >= module.height + 16) {
    // Place the supporting object at the rear or side of its own solid bay.
    const px = x + (width - 1) / 2;
    const foot = y - .5 + (deep - module.height + 4) / TILE;
    const size = modules[module.companion];
    const rear = place(module.companion, px, foot, 4.25).setOrigin(.5, 1);
    rear.setScale(Math.min(size.width / rear.width, size.height / rear.height,
      (wide - 6) / rear.width, (deep - module.height + 10) / rear.height));
  }
  if (height >= 2) {
    const shadow = place('station-shadow', x + (width - 1) / 2, y + height - 1, 4.12);
    shadow.setDisplaySize(Math.min(wide - 4, module.width * count + 5), 10).setAlpha(.68);
  }
  if (biome === 'rot' && ['rot-nest', 'rot-bench', 'rot-incubators', 'rot-vat-wall'].includes(style)) {
    const root = place('rot-attachment', x + (width - 1) / 2, y + height - .54, 2.2);
    root.setScale(.5).setFlipX(x > 0).setAlpha(.82);
  }
}
