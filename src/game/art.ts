import Phaser from 'phaser';
import { Tile } from './world';

type Paint = (ctx: CanvasRenderingContext2D) => void;

function texture(scene: Phaser.Scene, key: string, width: number, height: number, paint: Paint) {
  if (scene.textures.exists(key)) return;
  const canvas = scene.textures.createCanvas(key, width, height)!;
  paint(canvas.context);
  canvas.refresh();
  return canvas;
}

function ink(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function createArt(scene: Phaser.Scene) {
  const tiles = texture(scene, 'metro-tiles', 16 * 11, 16, ctx => {
    for (let tile = 1; tile <= Tile.Stripe; tile++) {
      ctx.save();
      ctx.translate(tile * 16, 0);
      ink(ctx, '#111525', 0, 0, 16, 16);
      ink(ctx, '#20263a', 0, 0, 15, 15);
      ink(ctx, '#252d43', 1, 1, 14, 1);
      ink(ctx, '#181e31', 0, 13, 15, 2);
      ink(ctx, '#303950', 2, 3, 1, 1);
      ink(ctx, '#303950', 12, 11, 1, 1);
      if (tile === Tile.Plate) {
        ink(ctx, '#303950', 3, 3, 9, 1);
        ink(ctx, '#111626', 4, 7, 7, 3);
        ink(ctx, '#354158', 4, 7, 5, 1);
        ink(ctx, '#485064', 11, 12, 1, 1);
      }
      if (tile === Tile.Grate) {
        ink(ctx, '#292f43', 2, 2, 12, 12);
        for (let i = 3; i < 13; i += 3) ink(ctx, '#111827', i, 3, 1, 10);
        ink(ctx, '#506073', 2, 13, 12, 1);
      }
      if (tile === Tile.TrackX || tile === Tile.TrackY || tile === Tile.Cable) {
        if (tile !== Tile.TrackX) { ctx.translate(16, 0); ctx.rotate(Math.PI / 2); }
        ink(ctx, '#13192a', 0, 3, 16, 10);
        for (const i of [3, 11]) ink(ctx, '#44445a', i, 3, 2, 10);
        ink(ctx, tile === Tile.Cable ? '#285d69' : '#676376', 0, 5, 16, 2);
        ink(ctx, tile === Tile.Cable ? '#368393' : '#494c64', 0, 10, 16, 1);
      }
      if (tile === Tile.Wall || tile === Tile.Block || tile === Tile.Door) {
        const door = tile === Tile.Door;
        ink(ctx, door ? '#552347' : '#39415a', 0, 0, 16, 10);
        ink(ctx, door ? '#ff238c' : '#4a6074', 0, 0, 16, 1);
        ink(ctx, '#131728', 0, 9, 16, 7);
        ink(ctx, '#242941', 1, 10, 14, 3);
        ink(ctx, '#303952', 3, 3, 10, 4);
        ink(ctx, '#647086', 2, 2, 1, 1);
        ink(ctx, '#647086', 13, 2, 1, 1);
        if (tile === Tile.Block) {
          ink(ctx, '#151e2f', 3, 3, 10, 5);
          ink(ctx, '#1d596b', 4, 3, 8, 1);
          ink(ctx, '#00e5ff', 5, 5, 4, 1);
        }
        if (door) ink(ctx, '#ff83ba', 6, 11, 4, 1);
      }
      if (tile === Tile.Stripe) {
        ink(ctx, '#382d2a', 0, 5, 16, 5);
        for (let i = 0; i < 16; i += 4) {
          ink(ctx, '#8a6237', i, 5, 2, 2);
          ink(ctx, '#8a6237', i + 1, 7, 2, 2);
        }
      }
      ctx.restore();
    }
  });
  if (tiles) {
    for (let i = 0; i <= Tile.Stripe; i++) tiles.add(i, 0, i * 16, 0, 16, 16);
  }

  texture(scene, 'actors', 32 * 8, 32, ctx => {
    const palettes = [
      ['#159ab3', '#99fcff'], ['#8d344a', '#ff654f'], ['#63678c', '#ffc350'], ['#7a3d70', '#ff55a5'],
      ['#3b5272', '#00e5ff'], ['#575382', '#ab80ff'], ['#6b5260', '#ffb629'], ['#5a355c', '#ff238c']
    ];
    palettes.forEach(([armor, lamp], i) => {
      ctx.save();
      ctx.translate(i * 32, 0);
      const mech = i > 5;
      const wide = mech ? 4 : i === 4 ? 3 : 0;
      ink(ctx, '#090b14', 7 - wide, 9, 17 + wide * 2, 15);
      ink(ctx, '#090b14', 11, 5, 10, 5);
      ink(ctx, '#090b14', 9 - wide, 23, 6, 4);
      ink(ctx, '#090b14', 18 + wide, 23, 6, 4);
      ink(ctx, '#131a2b', 10 - wide, 21, 5, 4);
      ink(ctx, '#293149', 18 + wide, 21, 5, 4);
      ink(ctx, armor, 8 - wide, 11, 16 + wide * 2, 9);
      ink(ctx, '#252c44', 12, 7, 9, 12);
      ink(ctx, '#3e4a5e', 13, 7, 7, 2);
      ink(ctx, lamp, 14, 10, 7, 2);
      ink(ctx, '#131929', 12, 16, 10, 6);
      ink(ctx, armor, 14, 17, 7, 3);
      ink(ctx, lamp, 17, 18, 3, 1);
      ink(ctx, i === 0 ? '#de397d' : lamp, 9 - wide, 13, 2, 2);
      ink(ctx, '#131823', 21 + wide, 14, 7 - wide, 5);
      ink(ctx, lamp, 24 + wide, 15, 3, 1);
      if (i === 4) {
        ink(ctx, '#34496a', 3, 12, 6, 5);
        ink(ctx, '#34496a', 23, 12, 6, 5);
        ink(ctx, lamp, 4, 12, 3, 1);
        ink(ctx, lamp, 25, 12, 3, 1);
      }
      if (i === 5 || mech) {
        ink(ctx, '#253146', 6, 7, 5, 15);
        ink(ctx, armor, 6, 8, 4, 12);
        ink(ctx, lamp, 6, 9, 1, 8);
      }
      if (mech) {
        ink(ctx, armor, 4, 14, 4, 8);
        ink(ctx, armor, 25, 12, 4, 10);
        ink(ctx, lamp, 26, 13, 2, 2);
      }
      ctx.restore();
    });
  });
  const actorAtlas = scene.textures.get('actors');
  if (!actorAtlas.has('pilot')) {
    ['pilot', 'cyborg', 'gunner', 'sniper', 'drone', 'guard', 'brute', 'warden'].forEach((name, i) =>
      actorAtlas.add(name, 0, i * 32, 0, 32, 32));
  }

  const props = texture(scene, 'props', 24 * 12, 24, ctx => {
    ['#00e5ff', '#ffb629', '#ff238c', '#46ff91', '#9655ff', '#ffb629', '#46ff91', '#85e9ff', '#46ff91', '#69a5ff', '#ffd670', '#ff84bd'].forEach((color, i) => {
      ctx.save();
      ctx.translate(i * 24, 0);
      ink(ctx, '#090b14', 2, 5, 20, 15);
      ink(ctx, '#30394f', 3, 6, 18, 11);
      ink(ctx, '#151d2e', 3, 14, 18, 5);
      ink(ctx, '#4d5b73', 4, 7, 16, 2);
      ink(ctx, '#1b2435', 6, 10, 12, 3);
      ink(ctx, color, 9, 10, 6, 2);
      ink(ctx, color, 4, 15, 2, 2);
      ink(ctx, color, 18, 15, 2, 2);
      if (i === 3) {
        ink(ctx, color, 10, 6, 4, 12);
        ink(ctx, color, 6, 10, 12, 4);
      }
      if (i === 5 || i === 6) {
        ink(ctx, '#090b14', 6, 1, 12, 18);
        ink(ctx, '#3c4964', 7, 2, 10, 15);
        ink(ctx, '#121e2c', 8, 4, 8, 7);
        ink(ctx, color, 9, 6, 6, 1);
        ink(ctx, color, 11, 8, 4, 1);
        ink(ctx, '#233044', 8, 12, 8, 3);
        ink(ctx, '#69758a', 9, 13, 1, 1);
        ink(ctx, '#69758a', 12, 13, 1, 1);
      }
      if (i === 7) {
        ink(ctx, '#080d19', 5, 6, 14, 11);
        ink(ctx, '#22586e', 7, 7, 10, 9);
        ink(ctx, color, 9, 8, 6, 7);
        ink(ctx, '#ebffff', 11, 9, 2, 4);
        ink(ctx, '#268ca4', 9, 14, 6, 1);
      }
      if (i === 8) {
        ink(ctx, '#111827', 3, 5, 18, 12);
        ink(ctx, '#345d57', 4, 6, 16, 10);
        ink(ctx, '#0f2931', 6, 8, 12, 6);
        ink(ctx, color, 11, 8, 2, 6);
        ink(ctx, color, 9, 9, 2, 2);
        ink(ctx, color, 13, 9, 2, 2);
      }
      if (i === 9) {
        ink(ctx, '#111827', 5, 1, 14, 19);
        ink(ctx, '#344c6b', 6, 2, 12, 16);
        ink(ctx, '#101e34', 7, 4, 10, 7);
        ink(ctx, color, 8, 5, 8, 1);
        ink(ctx, '#a4e7ff', 9, 8, 5, 1);
        ink(ctx, '#6c8198', 8, 13, 8, 2);
        ink(ctx, '#ffb629', 15, 16, 2, 1);
      }
      if (i === 10 || i === 11) {
        ink(ctx, '#0b1321', 2, 2, 20, 17);
        ink(ctx, i === 10 ? '#58433a' : '#513249', 3, 3, 18, 15);
        ink(ctx, color, 3, 3, 18, 2);
        ink(ctx, '#1b2234', 5, 6, 14, 8);
        if (i === 10) {
          ink(ctx, color, 7, 8, 10, 2);
          ink(ctx, color, 8, 11, 3, 1);
          ink(ctx, color, 13, 11, 3, 1);
        } else {
          ink(ctx, color, 11, 7, 2, 7);
          ink(ctx, color, 8, 9, 8, 2);
        }
        ink(ctx, '#6d7f94', 5, 16, 14, 1);
      }
      ctx.restore();
    });
  });
  if (props) ['cache', 'supply', 'tech', 'med', 'gate', 'relay', 'relay-online', 'core', 'evac', 'service', 'merchant', 'clinic'].forEach((name, i) => props.add(name, 0, i * 24, 0, 24, 24));

  const eventProps = texture(scene, 'event-props', 24 * 5, 24, ctx => {
    ['#f4cb83', '#dd8aa1', '#83cdfa', '#b48bfd', '#d2ab81'].forEach((accent, i) => {
      ctx.save();
      ctx.translate(i * 24, 0);
      ink(ctx, '#0b1020', 2, 4, 20, 17);
      ink(ctx, '#3f485c', 4, 6, 16, 13);
      ink(ctx, '#283044', 5, 8, 14, 8);
      ink(ctx, accent, 5, 7, 14, 1);
      if (i === 0) {
        ink(ctx, accent, 10, 4, 4, 11);
        ink(ctx, '#fae8cb', 11, 5, 2, 3);
      } else if (i === 1) {
        ink(ctx, '#6d7080', 7, 8, 10, 8);
        ink(ctx, accent, 10, 10, 4, 2);
      } else if (i === 2) {
        ink(ctx, '#15243a', 7, 7, 10, 7);
        ink(ctx, accent, 8, 8, 7, 2);
      } else if (i === 3) {
        ink(ctx, '#848095', 7, 6, 7, 8);
        ink(ctx, accent, 8, 8, 4, 2);
        ink(ctx, '#5e5774', 9, 14, 8, 3);
      } else {
        ink(ctx, '#171b29', 10, 8, 4, 9);
        ink(ctx, accent, 10, 10, 4, 4);
      }
      ctx.restore();
    });
  });
  if (eventProps) ['beacon', 'robot', 'terminal', 'suit', 'crate'].forEach((frame, i) =>
    eventProps.add(frame, 0, i * 24, 0, 24, 24));

  texture(scene, 'last-train', 116, 22, ctx => {
    for (const x of [1, 58]) {
      ink(ctx, '#0b1120', x, 3, 55, 17);
      ink(ctx, '#44506a', x + 1, 4, 53, 14);
      ink(ctx, '#273449', x + 1, 11, 53, 6);
      ink(ctx, '#2da7ac', x + 2, 14, 51, 2);
      for (const offset of [6, 17, 28, 39]) {
        ink(ctx, '#121c30', x + offset, 6, 8, 6);
        ink(ctx, '#536d82', x + offset + 1, 7, 6, 1);
      }
      ink(ctx, '#111827', x + 4, 18, 9, 3);
      ink(ctx, '#111827', x + 41, 18, 9, 3);
    }
    ink(ctx, '#bffcff', 112, 6, 2, 2);
    ink(ctx, '#88e8ff', 112, 14, 2, 2);
    ink(ctx, '#ff5469', 1, 7, 2, 2);
  });

  texture(scene, 'spark', 5, 5, ctx => {
    ink(ctx, '#fff', 1, 2, 3, 1);
    ink(ctx, '#fff', 2, 1, 1, 3);
  });
  texture(scene, 'slug', 9, 3, ctx => {
    ink(ctx, '#a3a3b6', 0, 1, 8, 1);
    ink(ctx, '#fff', 4, 0, 5, 3);
  });
  texture(scene, 'orb', 9, 9, ctx => {
    ink(ctx, '#6d6d86', 2, 0, 5, 9);
    ink(ctx, '#9090a9', 0, 2, 9, 5);
    ink(ctx, '#fff', 3, 2, 3, 5);
    ink(ctx, '#fff', 2, 3, 5, 3);
    ink(ctx, '#d4d4de', 7, 4, 2, 1);
  });
  texture(scene, 'ripple', 48, 48, ctx => {
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const distance = Math.hypot(x - 23.5, y - 23.5);
        if (distance > 20 && distance < 23) ink(ctx, distance > 21.3 ? '#757575' : '#fff', x, y, 1, 1);
      }
    }
  });
  texture(scene, 'light', 48, 48, ctx => {
    for (let y = 0; y < 48; y += 2) {
      for (let x = 0; x < 48; x += 2) {
        const distance = Math.hypot(x - 23, y - 23);
        if (distance > 23) continue;
        ctx.globalAlpha = Math.floor(((23 - distance) / 23) ** 2 * 15) / 24;
        ink(ctx, '#fff', x, y, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  });
}
