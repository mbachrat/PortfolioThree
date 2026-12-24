// Original low-poly, affine-textured environments for the lightweight 2D engine.
const LOOP=1500, TAU=Math.PI*2;
const wave=(distance,n,amplitude,phase=0)=>amplitude*Math.sin(distance*TAU*n/LOOP+phase);
const wrap=(x,n)=>((x%n)+n)%n;
const noise=n=>{let h=Math.imul(n^0x6d2b79f5,0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;};
export const tracks={
  overlook:{name:'Overlook Circuit',label:'Overlook',terrain:'HIGHLANDS',bend:z=>wave(z,2,165)+wave(z,4,72,.7)+wave(z,1,55),ground:['#717d4f','#606c46','#859263','#526444'],road:['#4c5252','#434849','#555a59'],curb:['#d8d3b4','#a35e49'],lane:'#e2d9b7',fog:'#8b9d99',gravel:'#303a32'},
  desert:{name:'Dune Circuit',label:'Desert',terrain:'DUNES',bend:z=>wave(z,1,220)+wave(z,3,106,.4)+wave(z,5,35),ground:['#be8551','#a76c42','#d29e65','#98613f'],road:['#5c5047','#50443c','#6c5c4d'],curb:['#efcc90','#a7563e'],lane:'#f6d9a3',fog:'#d3a17c',gravel:'#754b31'},
  space:{name:'Orbital Circuit',label:'Space',terrain:'ORBIT',bend:z=>wave(z,3,140,.15)+wave(z,6,45,.55)+wave(z,1,82),ground:['#35384e','#272a3b','#494d69','#222639'],road:['#363e51','#2b3243','#465267'],curb:['#a2e6ed','#7366c9'],lane:'#a2d9df',fog:'#424a75',gravel:'#161b2c'},
};
function poly(ctx,color,points){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
  for(let i=1;i<points.length;i++)ctx.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));ctx.closePath();ctx.fill();
}
const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
const fogCache=new Map();
function fog(color,fogColor,distance){
  const level=Math.max(0,Math.min(8,Math.floor((distance-70)/43)));
  if(!level)return color;
  const key=color+fogColor+level;
  if(!fogCache.has(key)){
    const a=rgb(color),b=rgb(fogColor),t=level*.085;
    fogCache.set(key,'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')');
  }
  return fogCache.get(key);
}
function skyBands(ctx,w,h,colors){
  for(let i=0;i<colors.length;i++){const y=Math.floor(i*h/colors.length);ctx.fillStyle=colors[i];ctx.fillRect(0,y,w,Math.ceil(h/colors.length)+1);}
}
function planet(ctx,x,y,r,colors){
  // Polygonal sphere: shade a small grid of latitude/longitude facets.
  const rows=6,cols=6,vertices=[];
  for(let j=0;j<=rows;j++){
    const v=-1+j*2/rows,half=Math.sqrt(Math.max(0,1-v*v));
    vertices[j]=Array.from({length:cols+1},(_,i)=>[x+r*half*(-1+2*i/cols),y+r*v]);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const light=(i+1)/cols*.65+j/rows*.35;
    const color=colors[Math.min(colors.length-1,Math.floor(light*colors.length))];
    poly(ctx,color,[vertices[j][i],vertices[j][i+1],vertices[j+1][i]]);
    poly(ctx,colors[Math.min(colors.length-1,Math.floor((light+.08)*colors.length))],[vertices[j][i+1],vertices[j+1][i+1],vertices[j+1][i]]);
  }
}
function peak(ctx,x,base,width,height,colors,seed,snow=false){
  const top=[x+width*(.41+noise(seed)*.16),base-height];
  const left=[x,base],right=[x+width,base],ridge=[x+width*.52,base-height*.35],foot=[x+width*.48,base];
  poly(ctx,colors[0],[left,top,ridge,foot]);poly(ctx,colors[1],[top,right,foot,ridge]);
  poly(ctx,colors[2],[left,[x+width*.19,base-height*.36],ridge,foot]);
  poly(ctx,colors[3],[ridge,right,foot]);
  if(snow){const cap=[top[0]+width*.12,top[1]+height*.28];poly(ctx,'#d9dfd6',[top,[top[0]-width*.16,top[1]+height*.26],cap]);poly(ctx,'#b2c3c4',[top,cap,[top[0]+width*.22,top[1]+height*.34]]);}
}
export function drawSky(ctx,track,s,w,horizon){
  const shift=Math.round(tracks[track].bend(s.distance)*.14);
  if(track==='desert'){
    skyBands(ctx,w,horizon,['#b86d64','#c47f69','#d69675','#e4b486','#e6bf91']);
    planet(ctx,374-shift*.08,27,22,['#ffe0a6','#f9d79d','#f4cf90','#e9bd7d']);
    // Faceted canyon mesas with layered sandstone faces.
    for(let i=-1;i<6;i++){
      const x=i*114-wrap(shift*.55,114),height=34+noise(i+18)*22,l=x+15,r=x+101,t=horizon-height,mid=x+57;
      const topL=[l+9,t],topR=[r-12,t+3],left=[x,horizon],right=[x+113,horizon];
      poly(ctx,'#92594c',[left,[l,t+13],topL,topR,[r,t+19],right]);
      poly(ctx,'#bc815d',[left,[l,t+13],topL,[mid,t+4],[mid-8,horizon]]);
      poly(ctx,'#9b5d49',[[mid,t+4],topR,[r,t+19],right,[mid-8,horizon]]);
      poly(ctx,'#d29970',[[l,t+13],[mid,t+4],topR,[r,t+19],[mid,t+15]]);
      poly(ctx,'#a66b50',[[x+7,horizon-13],[mid-3,horizon-19],[x+107,horizon-9],right,left]);
    }
    return;
  }
  if(track==='space'){
    skyBands(ctx,w,horizon,['#101329','#151932','#242342','#343656']);
    for(let i=0;i<76;i++){
      const x=wrap(noise(i*23+13)*w-shift*.18,w),y=Math.floor(noise(i*79+8)*(horizon-8)),sz=i%13===0?2:1;
      ctx.fillStyle=i%5===0?'#94b2d6':i%3===0?'#a59ad0':'#d7dcf1';ctx.fillRect(Math.floor(x),y,sz,sz);
    }
    const px=350-shift*.12,py=36;
    ctx.save();ctx.translate(px,py);ctx.rotate(-.24);ctx.strokeStyle='#7f73b7';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,58,15,0,0,TAU);ctx.stroke();ctx.restore();
    planet(ctx,px,py,30,['#b6a8d7','#9385bc','#7566a1','#534a7b']);
    ctx.save();ctx.translate(px,py);ctx.rotate(-.24);ctx.strokeStyle='#c8b6df';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,58,15,0,0,Math.PI);ctx.stroke();ctx.restore();
    planet(ctx,84+shift*.1,28,12,['#83b4d2','#5a98bd','#477da4','#3d6389']);
    for(let i=-1;i<7;i++)peak(ctx,i*86-wrap(shift*.42,86),horizon,108,14+noise(i+77)*20,['#454965','#333953','#525777','#242940'],i+30);
    return;
  }
  skyBands(ctx,w,horizon,['#7291ab','#839eae','#a0b7ba','#c5cfc1']);
  // Layered alpine silhouettes, snow-capped triangle faces and valley haze.
  for(let i=-1;i<6;i++)peak(ctx,i*115-wrap(shift*.22,115),horizon,147,44+noise(i+27)*24,['#899ead','#748a99','#a3b2b8','#657b8d'],i+19,true);
  for(let i=-1;i<7;i++)peak(ctx,i*89-wrap(shift*.63,89),horizon,114,21+noise(i+10)*26,['#6f8a7f','#536b62','#8a9b83','#445c55'],i+2);
}
// Small deterministic diffuse textures, cached once per palette. The two
// triangles of each tile use affine UV transforms like a late-90s console.
const textures=new Map(), TEX=32;
function getTexture(track,kind){
  const key=track+kind;
  if(textures.has(key))return textures.get(key);
  const c=document.createElement('canvas');c.width=c.height=TEX;
  const ctx=c.getContext('2d'),image=ctx.createImageData(TEX,TEX);
  const base=rgb(kind==='road'?tracks[track].road[0]:tracks[track].ground[0]);
  for(let y=0;y<TEX;y++)for(let x=0;x<TEX;x++){
    const at=(y*TEX+x)*4,grain=(noise(x*70+y*307+track.length*101)*2-1)*(kind==='road'?14:23);
    const patch=(noise(Math.floor(x/4)+Math.floor(y/3)*29)*2-1)*(kind==='road'?6:17);
    const fleck=noise(x*127+y*53)>.94?-19:0,dither=(x+y)%2?2:-2;
    for(let k=0;k<3;k++)image.data[at+k]=Math.max(0,Math.min(255,Math.round(base[k]+grain+patch+fleck+dither)));
    image.data[at+3]=255;
  }
  ctx.putImageData(image,0,0);textures.set(key,c);return c;
}
// A reusable CanvasPattern per context avoids clipping and drawing four or
// eight individual texture triangles for every near road strip. Its affine
// shear follows the projected center line while the polygon keeps true edges.
const patterns=new WeakMap();
function texturePattern(ctx,texture){
  let map=patterns.get(ctx);
  if(!map){map=new Map();patterns.set(ctx,map);}
  if(!map.has(texture))map.set(texture,ctx.createPattern(texture,'repeat'));
  return map.get(texture);
}
function roadStrip(ctx,a,b,l,r,color){
  ctx.fillStyle=color;ctx.beginPath();
  ctx.moveTo(a.center+a.half*l,a.y);ctx.lineTo(a.center+a.half*r,a.y);
  ctx.lineTo(b.center+b.half*r,b.y);ctx.lineTo(b.center+b.half*l,b.y);
  ctx.closePath();ctx.fill();
}
function texturedStrip(ctx,pattern,matrix,a,b,l,r,repeats,opacity){
  if(!pattern||!matrix||!pattern.setTransform||opacity<=0)return;
  const center=(l+r)/2,aw=a.half*(r-l),bw=b.half*(r-l);
  const ax=a.center+a.half*center,bx=b.center+b.half*center;
  matrix.a=(aw+bw)*.5/(TEX*repeats);matrix.b=0;
  matrix.c=(bx-ax)/TEX;matrix.d=(b.y-a.y)/TEX;
  matrix.e=ax-aw*.5;matrix.f=a.y;
  pattern.setTransform(matrix);ctx.globalAlpha=opacity;
  roadStrip(ctx,a,b,l,r,pattern);ctx.globalAlpha=1;
}
// Project coordinates continuously, rather than snapping near road edges to
// whole pixels on each frame. The low resolution and diffuse texture still
// provide the PS1 look, but motion along a curved road is less jumpy.
export function drawRoad(ctx,track,distance,project,w,h,horizon){
  const p=tracks[track],seg=9,end=distance+640;
  const asphalt=texturePattern(ctx,getTexture(track,'road')),earth=texturePattern(ctx,getTexture(track,'ground'));
  const matrix=typeof DOMMatrix==='undefined'?null:new DOMMatrix();
  ctx.fillStyle=p.fog;ctx.fillRect(0,horizon,w,h-horizon);
  const far=project(640);
  poly(ctx,fog(p.road[0],p.fog,640),[[far.center,horizon],[far.center+far.half,far.y],[far.center-far.half,far.y]]);
  let a=project(Math.max(0,Math.floor(end/seg)*seg-distance));
  for(let z=Math.floor(end/seg)*seg;z>distance-seg;z-=seg){
    const farD=Math.max(0,z-distance),nearD=Math.max(0,z-seg-distance);
    if(farD<=nearD)continue;
    const b=project(nearD),i=Math.floor(z/seg),stripe=i%2===0;
    // Reuse the near edge as the next strip's far edge. Projected far
    // strips below one output pixel need not be painted individually.
    if((b.y-a.y)*ctx.canvas.width/w<.55&&nearD>185){continue;}
    const shade=color=>fog(color,p.fog,farD);
    ctx.fillStyle=shade(p.ground[i%2]);ctx.fillRect(0,a.y,w,b.y-a.y+.35);
    for(const sign of [-1,1]){
      const q=sign*1.08,r=sign*(2.8+noise(i)*.5);
      roadStrip(ctx,a,b,q,r,shade(p.ground[2]));
      ctx.fillStyle=shade(p.ground[3]);ctx.beginPath();ctx.moveTo(a.center+a.half*q,a.y);ctx.lineTo(b.center+b.half*r,b.y);ctx.lineTo(b.center+b.half*q,b.y);ctx.closePath();ctx.fill();
    }
    roadStrip(ctx,a,b,-1.075,-1,shade(p.curb[stripe?1:0]));
    roadStrip(ctx,a,b,1,1.075,shade(p.curb[stripe?1:0]));
    roadStrip(ctx,a,b,-1,1,shade(p.road[i%3===0?1:0]));
    // Soft fade toward the horizon avoids a noticeable texture pop at the
    // distance cutoff. Draw the entire road with one repeating texture fill.
    if(farD<185&&b.y-a.y>=1){
      texturedStrip(ctx,asphalt,matrix,a,b,-1,1,2,.72*Math.min(1,(185-farD)/35));
      if(farD<115){
        const alpha=.72*Math.min(1,(115-farD)/30);
        texturedStrip(ctx,earth,matrix,a,b,-3.1,-1.12,1,alpha);
        texturedStrip(ctx,earth,matrix,a,b,1.12,3.1,1,alpha);
      }
    }
    if(i%4<2)for(const lane of [-1/3,1/3])roadStrip(ctx,a,b,lane-.009,lane+.009,shade(p.lane));
    if(track==='space'&&i%2===0){roadStrip(ctx,a,b,-1.12,-1.085,shade('#6192b0'));roadStrip(ctx,a,b,1.085,1.12,shade('#6192b0'));}
    if(wrap(z,LOOP)<=seg)for(let n=0;n<12;n++)roadStrip(ctx,a,b,-1+n/6,-1+(n+1)/6,shade(n%2?'#e9e3cc':'#252b2a'));
    a=b;
  }
}
export function roadside(ctx,track,x,y,size,distance=0,variant=0){
  if(size<3)return;
  const scale=size,shade=color=>fog(color,tracks[track].fog,distance);
  const shape=(color,pts)=>poly(ctx,shade(color),pts.map(([dx,dy])=>[x+dx*scale,y+dy*scale]));
  const shadow=()=>shape(track==='space'?'#151b2c':track==='desert'?'#875a3b':'#414f35',[[-.42,0],[.28,-.05],[.58,.1],[-.1,.16]]);
  shadow();
  if(track==='desert'){
    if(variant%3===0){
      shape('#a86945',[[-.55,0],[-.42,-.48],[-.18,-.77],[.32,-.72],[.58,-.14],[.45,0]]);
      shape('#ce9a64',[[-.42,-.48],[-.18,-.77],[.32,-.72],[.12,-.46]]);
      shape('#85563f',[[.12,-.46],[.32,-.72],[.58,-.14],[.45,0],[.12,0]]);
      shape('#ae794f',[[-.55,0],[-.42,-.48],[.12,-.46],[.12,0]]);return;
    }
    // Six-sided cactus trunk and arms with separate sun/shadow faces.
    shape('#395c43',[[-.13,0],[-.15,-.91],[-.07,-1.03],[.07,-1.03],[.14,-.90],[.14,0]]);
    shape('#6e8e59',[[-.13,0],[-.15,-.91],[-.07,-1.03],[0,-.94],[0,0]]);
    shape('#54704a',[[-.36,-.68],[-.25,-.72],[-.23,-.43],[-.02,-.43],[-.02,-.30],[-.31,-.30],[-.36,-.37]]);
    shape('#375a45',[[.13,-.49],[.25,-.49],[.25,-.80],[.37,-.83],[.40,-.74],[.39,-.41],[.13,-.36]]);return;
  }
  if(track==='space'){
    shape('#4b5276',[[-.33,0],[-.43,-.50],[0,-1.16],[.38,-.52],[.31,0]]);
    shape('#8998c9',[[-.43,-.50],[0,-1.16],[0,0],[-.33,0]]);
    shape('#5f6a9a',[[0,-1.16],[.38,-.52],[.31,0],[0,0]]);
    shape('#a9d4de',[[0,-1.16],[.17,-.63],[0,-.37]]);return;
  }
  // Low-poly conifer: several tapered pyramid faces and a shaded trunk.
  shape('#594a36',[[-.065,0],[-.07,-.66],[.08,-.66],[.08,0]]);
  for(let i=0;i<3;i++){
    const top=-1.15+i*.19,bottom=top+.52,wide=.23+i*.07;
    shape('#345644',[[0,top],[-wide,bottom],[0,bottom-.02]]);
    shape('#57794e',[[0,top],[0,bottom-.02],[wide*.85,bottom]]);
    shape('#263f36',[[-wide,bottom],[0,bottom-.02],[wide*.85,bottom],[0,bottom+.07]]);
  }
}
