// Tiny draw-only arcade effects and local personal records. No new libraries,
// network calls or tracking.
const STORAGE_KEY='mb-arcade-best-times-v1';
export function readBestTimes(){
  try{
    const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'),out={};
    for(const key of ['overlook','desert','space'])if(Number.isFinite(value?.[key])&&value[key]>0)out[key]=value[key];
    return out;
  }catch{return {};}
}
export function saveBestTimes(times){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(times));}catch{}}
export function rivalsDistance(car,t){
  const acceleration=75,ramp=car.speed/acceleration;
  return car.offset+(t<ramp ? .5*acceleration*t*t : car.speed*t-.5*car.speed*ramp);
}
const signStyles={
  overlook:{border:'#e5e5c4',face:'#38654c',shade:'#244b40',post:'#7f8a81',text:'#f3efcd'},
  desert:{border:'#f6d6a0',face:'#a65e35',shade:'#783c2c',post:'#89774e',text:'#fff1c6'},
  space:{border:'#9ae6f0',face:'#483c86',shade:'#25294f',post:'#738bac',text:'#e2faff'},
};
export function questionSign(ctx,track,x,y,size){
  if(size<3)return;
  const c=signStyles[track];
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size/32,size/32);
  // Signboard mounted in the lane; collision triggers the question.
  ctx.fillStyle='#161e2580';ctx.fillRect(-10,0,20,2);
  ctx.fillStyle=c.post;ctx.fillRect(-2,-17,4,18);ctx.fillStyle=c.shade;ctx.fillRect(1,-17,2,18);
  ctx.fillStyle=c.shade;ctx.fillRect(-18,-43,36,27);
  ctx.fillStyle=c.border;ctx.fillRect(-17,-42,34,25);
  ctx.fillStyle=c.face;ctx.fillRect(-15,-40,30,21);
  // Large pixel question mark with a separate dot.
  ctx.fillStyle=c.text;ctx.fillRect(-5,-37,10,3);ctx.fillRect(3,-34,4,5);ctx.fillRect(-2,-30,7,3);ctx.fillRect(-2,-27,3,3);ctx.fillRect(-2,-22,3,2);
  if(track==='space'){ctx.fillStyle='#77e9f066';ctx.fillRect(-19,-44,38,1);ctx.fillRect(-19,-16,38,1);}
  ctx.restore();
}
export function updateDrivingEffects(s,dt,braking,reduced){
  const target=reduced?0:-s.steer*.031;
  s.bank+=(target-s.bank)*Math.min(1,dt*7);
  s.smoke=s.smoke.filter(p=>p.life>0);
  for(const p of s.smoke){p.life-=dt;p.y+=dt*38;p.x+=p.vx*dt;p.size+=dt*18;}
  if(reduced||!braking||s.speed<25){s.smokeCarry=0;return;}
  s.smokeCarry+=dt;
  if(s.smokeCarry>=.075){
    s.smokeCarry=0;
    for(const side of [-1,1]){
      const n=s.smokeSerial++;
      s.smoke.push({x:240+side*25,y:245,life:.45,size:5+(n%3),vx:side*(8+n%5)});
    }
    if(s.smoke.length>18)s.smoke.splice(0,s.smoke.length-18);
  }
}
export function drawSmoke(ctx,s){
  for(const p of s.smoke){
    const alpha=Math.max(0,p.life/.45)*.49;
    ctx.globalAlpha=alpha;
    ctx.fillStyle=s.track==='desert'?'#f0c794':s.track==='space'?'#c6cde2':'#d8d9d2';
    const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.size);
    ctx.fillRect(x-z*.5,y-z*.5,z,z);ctx.fillRect(x-z*.28,y-z*.85,z*.55,z*.55);
  }
  ctx.globalAlpha=1;
}
export function drawSpeedLines(ctx,s,w,h){
  if(s.boost<=0||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  ctx.save();ctx.globalAlpha=.48;ctx.strokeStyle='#fff0b1';ctx.lineWidth=1;
  for(let i=0;i<12;i++){
    const side=i%2?1:-1,progress=((s.time*2.4+i*.183)%1),y=106+progress*(h-90);
    const x=w/2+side*(90+progress*150),len=11+progress*32;
    ctx.beginPath();ctx.moveTo(Math.round(x),Math.round(y));ctx.lineTo(Math.round(x+side*len*.8),Math.round(y+len*.5));ctx.stroke();
  }
  ctx.restore();
}
