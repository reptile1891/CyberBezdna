import type Phaser from 'phaser';
import { shirts } from './data/room';

import { female } from './identity';

// Draw the approved hair, skin and implant details over the 55 casual poses.
// Find each moving head from the first opaque pixel row, including the bob.
function personalDetails(ctx:CanvasRenderingContext2D, pixels:ImageData, look:number) {
  const {data,width}=pixels;
  const hair=['#261c22','#0d1928','#939297','#644032','#a8431f','#281b21','#101b31','#d8ccbf','#1e1620','#bc4b20'][look-1];
  const accent=['#624a40','#1a91a1','#c4c0b9','#935b39','#f17029','#604035','#198798','#fff5dc','#503337','#f98935'][look-1];
  const woman=female(look);
  const dark=look===4 || look===9;
  const tint=parseInt(accent.slice(1),16);
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{
    ctx.fillStyle=c;
    ctx.fillRect(x,y,w,h);
  };
  for(let frame=0;frame<55;frame++) {
    const row=Math.floor(frame/11), left=(frame%11)*80, top=row*130;
    let first=0, lo=80, hi=0;
    for(let y=0;y<18;y++) {
      for(let x=15;x<65;x++) {
        if(data[((top+y)*width+left+x)*4+3]<120) continue;
        if(!first) first=y;
        lo=Math.min(lo,x); hi=Math.max(hi,x);
      }
      if(first && y-first>=6) break;
    }
    if(!first || hi<lo) continue;
    const x=left+Math.round((lo+hi)/2), y=top+first;
    const side=row===2, back=row>=3;
    ctx.save();
    ctx.translate(x,y);
    // Keep the facial shading from each original directional frame. Dye
    // individual hair pixels according to their luminance, preserving edges.
    for(let j=0;j<20;j++) for(let i=-9;i<=9;i++) {
      const n=((y+j)*width+x+i)*4;
      if(data[n+3]<120) continue;
      const r=data[n], green=data[n+1], b=data[n+2];
      const lum=(r+green+b)/3;
      const skin=r>green*1.14 && green>b*1.05;
      const beard=look===3 && j>=14 && j<20 && !back && Math.abs(i)<6;
      if((j<7 || back && j<14 || beard || j<12 && i< -4) && !skin) {
        if(lum<18) continue;
        const k=Math.min(1,(lum-16)/65);
        for(let c=0;c<3;c++) {
          const value=(tint>>((2-c)*8))&255;
          data[n+c]=Math.min(255,10+value*k+Math.max(0,lum-70)*.6);
        }
      } else if (woman && !back && j>=12 && j<19 && i> (side?0:-4) && i<(side?7:6) && lum>17) {
        const value=Math.min(207,lum*.7+88-4*Math.abs(i-2)-4*(j-12));
        data[n]=value*(dark?.61:1);data[n+1]=value*(dark?.34:.69);data[n+2]=value*(dark?.21:.50);
      }
    }
    ctx.putImageData(pixels,0,0,x-9,y,19,20);
    if(woman && !back) {
      rect(side?4:1,15,3,1,'#6d3834');
      rect(side?4:1,16,2,1,dark?'#9d5a48':'#e1aa86');
    }
    if(look===5 || look===10) {
      for(let i=0;i<5;i++) {
        rect(-5+i*2,-2+i%3,2,6,hair);
        rect(-5+i*2,-2+i%3,1,3,accent);
      }
    }
    if(look===2 || look===7) {
      rect(2,4,1,5,accent);rect(4,6,1,5,'#15566e');
      if(look===7) {rect(-8,6,3,10,hair);rect(-7,12,1,5,accent)}
    }
    if(look===6 || look===8 || look===9) {
      const start=row===4 ? -1 : -7;
      rect(start-2,2,5,4,hair);
      for(let i=0;i<(look===9?4:8);i++) {
        const a=start+(row===4?0:-2)-Math.round(Math.sin(i*.65+frame*.6)*1.5);
        rect(a-3,3+i*3,5,4,'#1d1b27');
        rect(a-2,3+i*3,3,3,hair);
        rect(a-1,4+i*3,1,2,accent);
      }
      rect(start-3,5,4,2,'#357288');
    }
    if(dark) {
      rect(-8,8,4,6,'#28303f');rect(-7,9,2,4,'#748b99');rect(-7,9,2,1,'#64f8ff');
      if (!back) rect(side?4:2,10,2,1,'#ffb03f');
    }
    ctx.restore();
  }
}

export function clothes(scene:Phaser.Scene,index:number,look:number) {
  if(!index && look===1) return 'rif-home';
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
    if(y%130>74) continue;
    for(let p=y*width*4;p<(y+1)*width*4;p+=4) {
      const r=data[p],g=data[p+1],b=data[p+2];
      if((look===4 || look===9) && r>g*1.12 && g>b && data[p+3]) {
        data[p]=r*.59;data[p+1]=g*.50;data[p+2]=b*.51;
      }
      if(!index || y%130<15 || y%130>62) continue;
      if(g-r<9 || b<g-5 || b>g+26) continue;
      const shade=Math.min(1,(g-r)/24);
      for(let c=0;c<3;c++) data[p+c]=data[p+c]*(1-shade)+shade*(rgb[c]*g/123+(c===2?10:0));
    }
  }
  ctx.putImageData(pixels,0,0);
  if(look!==1) personalDetails(ctx,pixels,look);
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
