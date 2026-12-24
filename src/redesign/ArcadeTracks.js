// Original low-resolution environments share the same lightweight racing engine.
const LOOP=1500, TAU=Math.PI*2;
const wave=(distance,n,amplitude,phase=0)=>amplitude*Math.sin(distance*TAU*n/LOOP+phase);
export const tracks={
  overlook:{name:'Overlook Circuit',label:'Overlook',terrain:'HIGHLANDS',bend:z=>wave(z,2,165)+wave(z,4,72,.7)+wave(z,1,55),ground:['#718d51','#69844b'],road:['#454d50','#42494b'],curb:['#e1dcc2','#a74344'],lane:'#d2cdaa'},
  desert:{name:'Dune Circuit',label:'Desert',terrain:'DUNES',bend:z=>wave(z,1,220)+wave(z,3,106,.4)+wave(z,5,35),ground:['#bf8552','#b77947'],road:['#51413e','#4b3a38'],curb:['#eed49f','#ae5441'],lane:'#f5deae'},
  space:{name:'Orbital Circuit',label:'Space',terrain:'ORBIT',bend:z=>wave(z,3,140,.15)+wave(z,6,45,.55)+wave(z,1,82),ground:['#302e4f','#28253f'],road:['#262c40','#23283d'],curb:['#a5e5fa','#7469da'],lane:'#8abbd0'},
};
function polygon(ctx,color,points){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();
}
function pixelPlanet(ctx,x,y,r,a,b){
  for(let dy=-r;dy<=r;dy+=2){
    const half=Math.sqrt(Math.max(0,r*r-dy*dy));
    ctx.fillStyle=dy%12<4?b:a;ctx.fillRect(Math.round(x-half),Math.round(y+dy),Math.round(half*2),2);
  }
}
export function drawSky(ctx,track,s,w,horizon){
  const shift=Math.round(tracks[track].bend(s.distance)*.1);
  if(track==='desert'){
    ctx.fillStyle='#d78e70';ctx.fillRect(0,0,w,horizon);
    ctx.fillStyle='#e7af80';ctx.fillRect(0,44,w,horizon-44);
    pixelPlanet(ctx,370-shift*.12,31,25,'#f9d597','#ffdfa4');
    // A distant layered mesa skyline and ochre dune silhouette.
    for(let i=-1;i<5;i++){
      const x=i*130-wrap(shift*.7,130),height=34+(i%2===0?10:0);
      polygon(ctx,'#9a574b',[[x,horizon],[x+10,horizon-height+9],[x+30,horizon-height+9],[x+35,horizon-height],[x+85,horizon-height],[x+89,horizon-height+13],[x+110,horizon-height+13],[x+124,horizon]]);
      polygon(ctx,'#ba7152',[[x+18,horizon],[x+35,horizon-22],[x+65,horizon-22],[x+70,horizon-12],[x+102,horizon-12],[x+110,horizon]]);
    }
    ctx.fillStyle='#cf955d';ctx.fillRect(0,horizon-8,w,8);
    return;
  }
  if(track==='space'){
    ctx.fillStyle='#10152d';ctx.fillRect(0,0,w,horizon);
    for(let i=0;i<78;i++){
      const x=wrap(i*137+17-shift*.14,w),y=wrap(i*53+11,horizon-10),sz=i%13===0?2:1;
      ctx.fillStyle=i%5===0?'#8fb4dd':i%3===0?'#a99dd9':'#e0e4f1';ctx.fillRect(Math.floor(x),y,sz,sz);
    }
    const px=360-shift*.13,py=34;
    ctx.save();ctx.translate(px,py);ctx.rotate(-.18);ctx.strokeStyle='#7569ae';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,45,12,0,0,TAU);ctx.stroke();ctx.restore();
    pixelPlanet(ctx,px,py,23,'#8777bb','#a093ca');
    ctx.save();ctx.translate(px,py);ctx.rotate(-.18);ctx.strokeStyle='#b2a2dc';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,45,12,0,0,Math.PI);ctx.stroke();ctx.restore();
    pixelPlanet(ctx,83+shift*.1,27,11,'#5a98bd','#83b4d2');
    // Low, irregular lunar rock formations give the track a distinct horizon.
    polygon(ctx,'#242541',[[0,horizon],[0,horizon-7],[28,horizon-16],[48,horizon-12],[72,horizon-20],[105,horizon-9],[151,horizon-13],[182,horizon-5],[229,horizon-10],[285,horizon-8],[329,horizon-17],[367,horizon-10],[415,horizon-18],[480,horizon-7],[480,horizon]]);
    return;
  }
  ctx.fillStyle='#849fbd';ctx.fillRect(0,0,w,horizon);
  ctx.fillStyle='#bacaac';ctx.fillRect(0,75,w,18);
  ctx.fillStyle='#e4d99c';ctx.fillRect(365,17,33,33);
  for(let layer=0;layer<2;layer++){
    ctx.fillStyle=layer?'#759882':'#687e99';
    ctx.beginPath();ctx.moveTo(0,horizon);
    for(let x=-24;x<=w+24;x+=16){
      const v=x+shift*(layer+.5);
      const y=(layer?75:59)-Math.abs(Math.sin(v*.018+layer)*Math.cos(v*.011))*(layer?17:29);
      ctx.lineTo(x,Math.round(y/4)*4);
    }
    ctx.lineTo(w,horizon);ctx.closePath();ctx.fill();
  }
}
const wrap=(x,n)=>((x%n)+n)%n;
export function roadside(ctx,track,x,y,size){
  if(size<3)return;
  x=Math.round(x);y=Math.round(y);size=Math.round(size);
  if(track==='desert'){
    // Saguaro cactus, warm shadow, pale highlight.
    ctx.fillStyle='#7b5737';ctx.fillRect(x-size*.27,y-2,size*.58,3);
    ctx.fillStyle='#3f684d';ctx.fillRect(x-size*.11,y-size*.9,size*.22,size*.9);
    ctx.fillRect(x-size*.34,y-size*.67,size*.14,size*.41);ctx.fillRect(x-size*.34,y-size*.37,size*.35,size*.12);
    ctx.fillRect(x+size*.20,y-size*.75,size*.14,size*.44);ctx.fillRect(x,y-size*.42,size*.34,size*.12);
    ctx.fillStyle='#79905d';ctx.fillRect(x-size*.06,y-size*.86,size*.06,size*.77);return;
  }
  if(track==='space'){
    // Faceted lunar crystal posts with cyan highlights.
    polygon(ctx,'#514c87',[[x-size*.28,y],[x-size*.36,y-size*.49],[x,y-size],[x+size*.36,y-size*.49],[x+size*.24,y]]);
    polygon(ctx,'#8b83c1',[[x-size*.36,y-size*.49],[x,y-size],[x,y],[x-size*.28,y]]);
    polygon(ctx,'#93c4db',[[x,y-size],[x+size*.14,y-size*.55],[x,y-size*.34]]);return;
  }
  ctx.fillStyle='#564f35';ctx.fillRect(x-size*.08,y-size*.44,size*.16,size*.44);
  ctx.fillStyle='#284e40';ctx.fillRect(x-size*.36,y-size*.75,size*.72,size*.45);
  ctx.fillRect(x-size*.22,y-size,size*.44,size*.4);
  ctx.fillStyle='#437a50';ctx.fillRect(x-size*.25,y-size*.8,size*.33,size*.35);
  ctx.fillRect(x-size*.14,y-size*.97,size*.21,size*.28);
}
