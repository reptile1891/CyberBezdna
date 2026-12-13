import type Phaser from 'phaser';
import type { Enemy } from './enemies';

// A shared pixel layer above visible sprites. Use the trimmed frame bounds:
// head heights and profile widths change from one animation cell to the next.
export function drawEnemyDetails(g: Phaser.GameObjects.Graphics, enemy: Enemy, time: number, rich: boolean) {
  const { kind, sprite: s, visual, phase } = enemy;
  const f = s.frame;
  const w = f.cutWidth * s.scaleX, h = f.cutHeight * s.scaleY;
  const x = s.x + (f.x + f.cutWidth / 2 - s.displayOriginX) * s.scaleX * (s.flipX ? -1 : 1);
  const y = s.y + (f.y - s.displayOriginY) * s.scaleY;
  const t = rich ? time * (1 + phase * .18) + enemy.id * .43 : 0;
  const facing = visual.facing;
  const front = facing > 0 && facing < 4;
  const profile = facing === 0 || facing === 4;
  const rear = s.flipX ? 1 : -1;
  const dark = 0x101324;
  const pixel = (dx: number, dy: number, width: number, height: number, color: number, a = 1) =>
    g.fillStyle(color, a * s.alpha).fillRect(Math.round(x + dx), Math.round(y + dy), width, height);
  const sides = [-1, 1];
  switch (kind) {
    case 'smuggler': {
      if (facing > 4) break;
      const a = profile ? rear * (w*.5 - 4) : facing === 2 ? 0 : rear * 4;
      const b = h * .32;
      const width = profile ? 4 : 9;
      pixel(a-width/2, b-3, width, 7, 0x213238);
      pixel(a-width/2, b-3, width, 1, 0x809490);
      pixel(a-width/2, b+1, width, 1, 0xd19747);
      pixel(a-1, b, 2, 3, 0xffc475);
      break;
    }
    case 'breaker': {
      // High industrial cab with a divided hazard stripe.
      const a = profile ? rear * 5 : 0;
      pixel(a-6, -2, 12, 8, dark);
      pixel(a-8, 0, 16, 5, dark);
      pixel(a-6, -1, 12, 2, 0x94766b);
      pixel(a-5, -1, 6, 1, 0xdbab70);
      pixel(a-7, 1, 14, 3, 0x452a29);
      for (let i = 0; i < 3; i++) {
        pixel(a-6 + 4*i, 3, 3, 1, 0xe87522);
        pixel(a-5 + 4*i, 2, 3, 1, 0xffbc41);
        pixel(a-4 + 4*i, 1, 3, 1, 0xffe98a);
      }
      break;
    }
    case 'disposer':
      // Two offset exhausts, on the back of the low chassis in profile.
      for (const side of sides) {
        const a = profile ? rear * 6 + side * 3 : side * 6;
        const top = side < 0 ? -4 : -2;
        pixel(a-2, top, 5, 10, dark);
        pixel(a-1, top+1, 3, 8, 0x544353);
        pixel(a-1, top+1, 3, 1, 0xff774a);
        pixel(a-2, top+3, 5, 1, 0x99624c);
        pixel(a-1, top+4, 1, 4, 0xc89268);
        pixel(a-2, top+8, 5, 1, 0x86462b);
        if (rich) pixel(a, top-1-(t*8+side+2)%5, 2, 1, 0xe9a394, .65);
      }
      break;
    case 'ironSentry':
    case 'turret':
    case 'laserDeck':
    case 'projector': {
      const color = kind === 'projector' ? 0x67ccff : kind === 'turret' ? 0xff6381 : 0xffad48;
      pixel(-4, 1, 9, 3, dark);
      pixel(-3, 2, 7, 1, color, .48);
      pixel(-1 + 2.5 * Math.sin(t * 3), 2, 3, 1, color);
      break;
    }
    case 'drone':
    case 'repair':
    case 'ironMite':
      for (const side of sides) {
        const dx = side * w * .39;
        pixel(dx-1,h*.52,3,2,kind === 'repair' ? 0x81ffce : 0xff84bb);
        if (rich) pixel(dx, h*.52+2, 1, 2+Math.round(Math.sin(t*13)), 0x89e2ff,.8);
      }
      break;
    case 'warden':
      for (const side of sides) {
        if (profile && side === 1) continue;
        const a = profile ? rear*2 : side * w * .18;
        pixel(a-1, 3, 3, 2, phase ? 0xff503c : 0xff637c);
        pixel(a, 3, 1, 1, 0xfff5dc);
      }
      if (front) {
        pixel(-4, h*.29, 9, 2, 0xb61c43);
        pixel(-1+Math.sin(t*4)*2.6, h*.29, 3, 1, 0xfff0a3);
      }
      break;
    case 'butcher':
      for (const side of sides) {
        if (profile && side === 1) continue;
        // Vented backpack running redder as the fight progresses.
        for (let i=0;i<3;i++) {
          const a = profile ? rear*7 : side * (w*.16 + i);
          pixel(a-2, 5+i*3, 5, 2, 0x451529);
          pixel(a-1, 5+i*3, 3, 1, phase ? 0xff4d36 : 0xff8f53, .78+.21*Math.sin(t*4+i));
        }
      }
      break;
    case 'architect':
      for (const side of sides) {
        const a = profile ? rear*8 + side * 5 : side * w * .26;
        pixel(a-2, 0, 5, 9, dark);
        pixel(a-3, 2, 7, 6, 0x412b30);
        pixel(a-2, 1, 5, 1, 0xe88e37);
        pixel(a-2, 2, 1, 5, 0x977877);
        pixel(a-1, 3, 3, 1, phase ? 0xff5726 : 0xffdc7d);
        pixel(a-1, 5, 3, 1, 0xe88e37);
        pixel(a-3, 7, 7, 1, 0x6a483d);
        if (rich) for (let i=0;i<3;i++) {
          const up = (t*16+i*4)%12;
          pixel(a+side*up*.29, -up-2, 1, 2, 0xffb34f, 1-up/12);
        }
      }
      break;
    case 'sporebearer':
    case 'incubator':
    case 'matriarch': {
      const boss = kind === 'matriarch';
      for (const side of sides) {
        const a = side*w*(boss ? .28 : .23);
        for (let i=0;i<7;i++) {
          const u = a + side * i * (boss ? 2 : .9);
          const v = h*.38 - Math.sin(i*.36)*h*.16 + Math.sin(t*2+i*.45)*i*.27;
          pixel(u-2,v-2,4,4,0x371c36);
          pixel(u-1,v-1,2,2,i===6 ? 0xbada60 : boss ? 0xbc458e : 0x926068);
          if (rich && i===6) {
            const up = (t*7+side*4+5)%13;
            pixel(u+Math.sin(t+side)*2,v-up-3,2,2,0xd3ff6e,1-up/13);
          }
        }
      }
      break;
    }
    case 'chorus':
    case 'chorusVoice':
    case 'dataGhost':
    case 'phantom':
    case 'dataClone': {
      const choir = kind === 'chorus';
      const count = choir ? 5 : kind === 'phantom' ? 2 : 1;
      for (const side of sides) for (let i=0;i<count;i++) {
        const a = side * (w*.44 + i*2.7);
        const size = (choir ? 8 : 3) + Math.round((choir ? 5 : 2)*Math.sin(t*3+i*1.6+side));
        const start = h*.46 - size;
        pixel(a,start,1,size*2,0x379bff,.64);
        pixel(a,start,1,2,0xafffff);
        pixel(a,start+size*2+2,1,1,0x65eaff);
      }
      break;
    }
    case 'reflection':
    case 'zeroCore':
    case 'zeroSegment':
    case 'seraph': {
      const core = kind === 'zeroCore';
      for (const side of sides) {
        const a = side * (w*.51 + Math.sin(t*2)*2);
        const mid = h*.53 + Math.cos(t*2)*3*side;
        const n = core ? 7 : kind === 'reflection' ? 3 : 4;
        for (let i=-n;i<=n;i++) {
          const span = 1+Math.floor((n-Math.abs(i))*.6);
          pixel(a-Math.floor(span/2)-1, mid+i*2, span+2, 2, dark);
          pixel(a-Math.floor(span/2), mid+i*2, span, 2, i===0 ? 0xffefb8 : i<0 ? 0xfa3989 : 0x952779);
        }
        if (rich) pixel(a,mid-n*2-5,1,3,0xffcf63);
      }
      break;
    }
  }
}
