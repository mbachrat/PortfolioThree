import React,{useEffect,useRef} from 'react';
import {tracks,drawSky,drawRoad,roadside} from './ArcadeTracks';
import {raceSprites,drawRival,drawPlayer} from './ArcadeCars';
import {recordDate} from './ArcadeLeaderboard';
import bmwFront from '../assets/images/BMWShowroom.webp';
import civicFront from '../assets/images/RivalCivicFront.webp';
import supraFront from '../assets/images/RivalSupraFront.webp';
import yellowFront from '../assets/images/RivalYellowFront.webp';
import './ArcadeVictory.css';

const W=480;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const carNames={bmw:'BMW M5',coupe:'Supra',sports:'Lamborghini',hatch:'Civic Type R'};
// Only request the new three-quarter renders when the first finish scene
// is mounted. Racing continues to use the existing compact rear views.
let frontSprites;
function finishSprites(){
  if(!frontSprites)frontSprites=Object.fromEntries(Object.entries({bmw:bmwFront,coupe:supraFront,sports:yellowFront,hatch:civicFront}).map(([key,src])=>{const sprite=new Image();sprite.src=src;return [key,sprite];}));
  return frontSprites;
}
function drawFront(ctx,sprites,car,x,y,width){
  const sprite=sprites[car];
  if(sprite?.complete&&sprite.naturalWidth){
    const height=width*sprite.naturalHeight/sprite.naturalWidth;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sprite,Math.round(x-width/2),Math.round(y-height),Math.round(width),Math.round(height));
  }else if(car==='bmw')drawPlayer(ctx,x,y,width,false,false,0);
  else drawRival(ctx,x,y,width,car);
}
const shirts=['#d2aa5b','#718c96','#b46951','#b9b9a4','#5a697c','#8a9e76'];
const skin=['#bd8b67','#e4b68c','#9d6e56','#d4a17b'];

function poly(ctx,color,points){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));
  for(let i=1;i<points.length;i++)ctx.lineTo(Math.round(points[i][0]),Math.round(points[i][1]));
  ctx.closePath();ctx.fill();
}

// Tiny articulated low-poly spectators. Each pair of hands converges,
// touches and separates; stagger the phases so the crowd feels alive.
function spectator(ctx,track,x,y,size,index,t){
  const space=track==='space',phase=(Math.sin(t*8.8+index*1.67)+1)*.5;
  const sleeve=space?['#b6c3c9','#a49fc8','#7aa5b6'][index%3]:shirts[index%shirts.length];
  const hand=space?'#d7dce3':skin[index%skin.length];
  const head=space?'#ced7e2':skin[(index+1)%skin.length];
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size/50,size/50);
  ctx.fillStyle='#111b204c';ctx.fillRect(-10,-2,21,4);
  poly(ctx,'#27323b',[[-9,-22],[9,-22],[8,-4],[2,-4],[0,-18],[-2,-4],[-8,-4]]);
  ctx.fillStyle='#151b22';ctx.fillRect(-10,-5,8,5);ctx.fillRect(2,-5,8,5);
  poly(ctx,sleeve,[[-10,-39],[-6,-43],[6,-43],[10,-39],[8,-21],[-8,-21]]);
  poly(ctx,space?'#6e8599':'#27303970',[[-10,-39],[-5,-39],[-4,-22],[-8,-21]]);
  if(space){poly(ctx,head,[[-8,-48],[-5,-55],[5,-55],[8,-48],[6,-41],[-6,-41]]);poly(ctx,'#33485d',[[-7,-49],[7,-49],[6,-45],[-6,-45]]);ctx.fillStyle='#99d7e3';ctx.fillRect(-5,-49,8,1);}
  else{poly(ctx,head,[[-6,-49],[-3,-52],[4,-52],[6,-47],[4,-41],[-4,-41]]);poly(ctx,index%2?'#352e2b':'#625449',[[-6,-49],[-3,-53],[4,-53],[6,-48],[-5,-47]]);}
  for(const side of [-1,1]){
    const elbowX=side*12,elbowY=-31,handX=side*(1.4+phase*8),handY=-35-phase*3;
    poly(ctx,sleeve,[[side*9,-39],[side*13,-36],[elbowX+side*2,elbowY],[elbowX-side*2,elbowY]]);
    poly(ctx,hand,[[elbowX-side*2,elbowY],[elbowX+side*2,elbowY-2],[handX+side*2,handY-2],[handX-side*2,handY+2]]);
    ctx.fillStyle=hand;ctx.fillRect(Math.round(handX-2),Math.round(handY-2),4,4);
  }
  ctx.restore();
}

function layout(h){
  const tall=h>W;
  const width=Math.min(282,Math.max(170,h*.94));
  const y=h*(tall ? .71 : .76);
  return {horizon:Math.round(h*(tall ? .32 : .31)),heroWidth:width,heroY:y,
    rivalY:y-width*.47-10,crowdY:y-width*.15,
    size:Math.min(57,Math.max(34,width*.20))};
}
function background(ctx,track,h,l){
  const horizon=l.horizon,s={distance:4500,track};
  drawSky(ctx,track,s,W,horizon);
  const project=d=>{
    const k=clamp(39/(d+20),.018,1.8);
    return {y:horizon+(h-horizon)/1.77*k,center:W/2,half:173*k,k};
  };
  drawRoad(ctx,track,s.distance,project,W,h,horizon);
  // Scenic roadside props in the same visual language as the selected map.
  for(const d of [270,170,110,75]){
    const p=project(d);
    roadside(ctx,track,p.center-p.half*1.6,p.y,p.k*66,d,Math.round(d));
    roadside(ctx,track,p.center+p.half*1.6,p.y,p.k*66,d,Math.round(d+1));
  }
  // A checkered winner's platform that remains visible behind the parked cars.
  const py=l.heroY-l.heroWidth*.04,ph=Math.max(9,l.heroWidth*.055);
  poly(ctx,'#202b30b0',[[W*.2,py],[W*.8,py],[W*.86,py+ph],[W*.14,py+ph]]);
  for(let i=0;i<14;i++){
    const a=W*.15+i*W*.05,b=a+W*.05;
    poly(ctx,i%2?'#233137':'#d9d4c1',[[a,py+ph],[b,py+ph],[b,py+ph+4],[a,py+ph+4]]);
  }
}
function drawCelebration(ctx,track,h,l,t,base,reduced,winner,sprites){
  ctx.drawImage(base,0,0);
  const ry=Math.max(l.horizon+32,l.rivalY);
  const size=Math.min(79,l.heroWidth*.29);
  const parked=['coupe','sports','hatch','bmw'].filter(car=>car!==winner);
  const middleY=ry-size*.13;
  const positions=[[W*.17,ry+size*.18,size],[W*(h>W ? .50 : .34),middleY,size*.92],[W*.83,ry+size*.18,size]];
  parked.forEach((car,i)=>{
    const [x,y,width]=positions[i];
    drawFront(ctx,sprites,car,x,y,width);
  });
  // Two small clusters stand beside the winner, in front of the parked rivals.
  [34,64,97,383,415,446].forEach((x,i)=>{
    const offset=[0,-11,6,5,-9,2][i];
    spectator(ctx,track,x,l.crowdY+offset,l.size*(i%3===1 ? .92 : 1),i,reduced?0:t);
  });
  // All four supplied front views share the same presentation angle.
  const entrance=reduced?1:1-Math.pow(1-clamp(t/.75,0,1),3);
  const width=l.heroWidth*(.92+.08*entrance),y=l.heroY+14*(1-entrance);
  ctx.fillStyle='#121a23a8';ctx.beginPath();ctx.ellipse(W/2,l.heroY-2,width*.46,Math.max(5,width*.045),0,0,Math.PI*2);ctx.fill();
  drawFront(ctx,sprites,winner,W/2,y,width);
}
function VictoryArt({track,winner}){
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)return;
    const base=document.createElement('canvas'),back=base.getContext('2d',{alpha:false});
    if(!back)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,sprites=finishSprites(),assets=[...Object.values(sprites),...raceSprites];
    let frame=0,h=270,l=layout(h),last=-Infinity,started=performance.now(),active=true;
    const render=(now=performance.now())=>{if(active)drawCelebration(ctx,track,h,l,(now-started)/1000,base,reduced,winner,sprites);};
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
      h=Math.round(clamp(W*rect.height/rect.width,170,1250));l=layout(h);
      canvas.width=base.width=W;canvas.height=base.height=h;
      ctx.imageSmoothingEnabled=back.imageSmoothingEnabled=false;background(back,track,h,l);render();
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    const loaded=()=>render();assets.forEach(sprite=>sprite.addEventListener('load',loaded));
    const tick=now=>{if(now-last>=70){last=now;render(now);}frame=requestAnimationFrame(tick);};
    if(!reduced)frame=requestAnimationFrame(tick);
    return()=>{active=false;observer.disconnect();cancelAnimationFrame(frame);assets.forEach(sprite=>sprite.removeEventListener('load',loaded));};
  },[track,winner]);
  return <canvas ref={ref} width={W} height="270" className="victory-canvas" aria-label={carNames[winner]+' winning car with three other cars and clapping spectators'}/>;
}
export default function ArcadeVictory({track,winner='bmw',place,time,worldRecord,onlineStatus,newWorldRecord,onContinue,onExit}){
  const won=winner==='bmw';
  return <section className={'race-victory victory-'+track+(won?'':' race-loss')} aria-label={won?'First place victory':'Race finish celebration'}>
    <VictoryArt track={track} winner={winner}/>
    <header className="victory-heading"><p>MB / ARCADE · {tracks[track].name}</p><h1>{won?<>First place<span>!</span></>:'Better luck next time'}</h1><div>{won?(newWorldRecord?'NEW WORLD RECORD':'CHECKERED FLAG · WINNER'):(place.toUpperCase()+' PLACE · '+carNames[winner].toUpperCase()+' WINS'+(newWorldRecord?' · NEW WORLD RECORD':''))}</div></header>
    <div className="victory-footer">
      <dl className="victory-stats"><div><dt>YOUR TIME</dt><dd>{time}s</dd><small>3 LAPS COMPLETE</small></div><div><dt>WORLD RECORD</dt><dd>{worldRecord?(worldRecord.timeMs/1000).toFixed(1)+'s':'—'}</dd><small>{worldRecord?recordDate(worldRecord.achievedAt):onlineStatus==='offline'?'OFFLINE':'UPDATING RECORD'}</small></div></dl>
      <div className="victory-actions"><button className="victory-continue" onClick={onContinue}>Continue <span aria-hidden="true">→</span></button><button onClick={onExit}>Back to garage</button></div>
    </div>
  </section>;
}
