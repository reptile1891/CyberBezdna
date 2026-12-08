import { gearFrames, gearImage } from '../game/art';
import type { ImplantId, WeaponId } from '../game/catalog';

type GearFrame = WeaponId | `implant-${ImplantId}`;

export function gearStyle(name: GearFrame) {
  const { x, y, w, h } = gearFrames.frames[name].frame;
  const { w: atlasWidth, h: atlasHeight } = gearFrames.meta.size;
  return `--gear-image:url("${gearImage}");--gear-x:${x}px;--gear-y:${y}px;--gear-w:${w}px;--gear-h:${h}px;--gear-atlas-w:${atlasWidth}px;--gear-atlas-h:${atlasHeight}px`;
}

export function gearIcon(name: GearFrame, large = false) {
  return `<span aria-hidden="true" class="gear-art${large ? ' gear-art-large' : ''}" style='${gearStyle(name)}'></span>`;
}
