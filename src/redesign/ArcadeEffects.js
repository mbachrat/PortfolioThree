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
// Every race gets independent, overlapping pace ranges. A Lamborghini
// has a modest edge on average, not a guaranteed win. Keep the two-by-two
// starting grid and the player's driving/boost physics unchanged.
const rivalGrid=[
  {offset:7,lane:-.35,model:'coupe',min:168,max:189,preview:148},
  {offset:23,lane:.35,model:'sports',min:172,max:192,preview:163},
  {offset:23,lane:-.35,model:'hatch',min:169,max:190,preview:177},
];
export function rivalsDistance(car,t){
  const acceleration=car.acceleration,ramp=car.speed/acceleration;
  if(t<ramp)return car.offset+.5*acceleration*t*t;
  const elapsed=t-ramp;
  // Integrate modest pace changes analytically. The value is independent
  // of frame rate, so slow motion and pause treat all cars consistently.
  const variation=car.amplitude?car.amplitude/car.frequency*(car.cosPhase-Math.cos(car.phase+elapsed*car.frequency)):0;
  return car.offset+.5*car.speed*ramp+car.speed*elapsed+variation;
}
function finishTime(car,length){
  let low=0,high=length/car.speed+8;
  for(let i=0;i<26;i++){
    const mid=(low+high)/2;
    if(rivalsDistance(car,mid)<length)low=mid;else high=mid;
  }
  return (low+high)/2;
}
export function createRivals(length,random=null){
  return rivalGrid.map(({offset,lane,model,min,max,preview})=>{
    const phase=random?random()*Math.PI*2:0;
    const car={offset,lane,model,
      speed:random?min+(max-min)*random():preview,
      acceleration:random?(model==='sports'?75:71)+12*random():75,
      amplitude:random?2+3*random():0,
      frequency:random?Math.PI*2/(7+4*random()):1,
      phase,cosPhase:Math.cos(phase)};
    return {...car,finishTime:finishTime(car,length)};
  });
}
export function playerPlace(rivals,distance,time,length){
  return 1+rivals.filter(car=>distance>=length?car.finishTime<time:rivalsDistance(car,time)>distance).length;
}
export function questionBox(ctx,x,y,size){
  if(size<3)return;
  ctx.save();ctx.translate(Math.round(x),Math.round(y-size*.15));ctx.scale(size/24,size/24);
  ctx.fillStyle='#302a23';ctx.fillRect(-14,-26,28,28);
  ctx.fillStyle='#a86a2f';ctx.fillRect(-12,-24,24,24);
  ctx.fillStyle='#e3bb56';ctx.fillRect(-10,-22,20,20);
  ctx.fillStyle='#f7e7a2';ctx.fillRect(-8,-20,16,2);ctx.fillRect(-8,-20,2,16);
  // Classic pixel question mark with a detached dot.
  ctx.fillStyle='#523e26';ctx.fillRect(-4,-19,8,3);ctx.fillRect(3,-16,3,5);ctx.fillRect(-2,-12,6,3);ctx.fillRect(-2,-9,3,2);ctx.fillRect(-2,-5,3,3);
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
