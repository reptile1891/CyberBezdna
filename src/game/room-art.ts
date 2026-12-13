import type Phaser from 'phaser';
import { shirts } from './data/room';

// Reuse one recoloured atlas for all three alternate shirts. Skin, trousers,
// hair and the little embroidered mark are outside the teal cloth palette.
export function clothes(scene:Phaser.Scene,index:number) {
  if(!index) return 'rif-home';
  const key='rif-home-dyed';
  const original=scene.textures.get('rif-home').getSourceImage() as HTMLImageElement;
  let atlas=scene.textures.exists(key)
    ? scene.textures.get(key) as Phaser.Textures.CanvasTexture : undefined;
  if(!atlas) {
    atlas=scene.textures.createCanvas(key,original.width,original.height)!;
    for(let i=0;i<55;i++) atlas.add(i,0,i%11*80,Math.floor(i/11)*130,80,130);
  }
  const ctx=atlas.getContext(), {width,height}=original;
  const ink=parseInt(shirts[index].ink.slice(1),16);
  const rgb=[ink>>16,(ink>>8)&255,ink&255];
  ctx.clearRect(0,0,width,height);
  ctx.drawImage(original,0,0);
  const pixels=ctx.getImageData(0,0,width,height);
  const data=pixels.data;
  for(let y=15;y<height;y++) {
    if(y%130<15 || y%130>62) continue;
    for(let p=y*width*4;p<(y+1)*width*4;p+=4) {
      const r=data[p],g=data[p+1],b=data[p+2];
      if(g-r<9 || b<g-5 || b>g+26) continue;
      const shade=Math.min(1,(g-r)/24);
      for(let c=0;c<3;c++) data[p+c]=data[p+c]*(1-shade)+shade*(rgb[c]*g/123+(c===2?10:0));
    }
  }
  ctx.putImageData(pixels,0,0);
  atlas.refresh();
  return key;
}

// The desk stays lit for reading while the windows cast cool light on the rug.
export function nightShade(scene:Phaser.Scene) {
  const key='quarters-late';
  if(!scene.textures.exists(key)) {
    const mask=scene.textures.createCanvas(key,512,288)!;
    const c=mask.getContext();
    c.fillStyle='rgba(4,10,39,.63)';
    c.fillRect(0,0,512,288);
    const pool=(x:number,y:number,w:number,h:number,ink:string)=>{
      c.save();
      c.translate(x,y);
      c.scale(w,h);
      const light=c.createRadialGradient(0,0,.1,0,0,1);
      light.addColorStop(0,ink);
      light.addColorStop(1,'transparent');
      c.fillStyle=light;
      c.fillRect(-1,-1,2,2);
      c.restore();
    };
    pool(85,67,62,70,'#050d23f8');
    c.globalCompositeOperation='destination-out';
    pool(224,85,76,77,'#fff');
    pool(342,61,55,47,'#ffffffaa');
    for(const x of [115,256,398]) pool(x,28,83,34,'#fff');
    c.globalCompositeOperation='source-over';
    for(const x of [115,256,398]) pool(x,175,59,132,'#046ccd33');
    mask.refresh();
  }
  return scene.add.image(256,144,key);
}

export function doorway(scene:Phaser.Scene) {
  const g=scene.add.graphics();
  // Lit bevels follow the two cut ends of the wall around the striped sill.
  for(const x of [193,315]) {
    g.fillStyle(0x062237).fillRect(x-1,264,6,24);
    g.fillStyle(0x247986).fillRect(x,265,4,19);
    g.fillStyle(0x8ffaff).fillRect(x+1,266,2,15);
  }
  for(const y of [239,246]) {
    for(let dx=0;dx<13;dx++) {
      const top=y+Math.floor(dx/2);
      g.fillStyle(0x0d2937).fillRect(242+dx,top,2,5).fillRect(268-dx,top,2,5);
      g.fillStyle(0x9dffff).fillRect(242+dx,top,2,3).fillRect(268-dx,top,2,3);
    }
  }
  return g;
}
