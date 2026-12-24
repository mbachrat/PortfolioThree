import React, {useEffect,useRef,useState} from 'react';
import './ArcadeRace.css';

const W=480,H=270,HORIZON=91, LAP=1500, LAPS=3, MAX=200;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=(x,n)=>((x%n)+n)%n;
// Alternating sweeps and tighter S-bends; shared path for steering and projection.
const ROAD_HALF=145;
const bend=z=>165*Math.sin(z*Math.PI*4/LAP)+72*Math.sin(z*Math.PI*8/LAP+.7)+55*Math.sin(z*Math.PI*2/LAP);
const BOOST=265, BOOST_TIME=2, PENALTY_TIME=1;
const questions=[
  {text:'What kind of engineering did Matthew study?',choices:['Mechanical engineering','Civil engineering'],correct:0},
  {text:'What is Matthew currently building?',choices:['Morning Club','Other Sunday'],correct:1},
  {text:'Where is Matthew employed?',choices:['EllisDon','WSP'],correct:0},
  {text:'Which sport is listed as an interest?',choices:['Sailing','Skiing'],correct:1},
  {text:'What does Matthew have an interest in?',choices:['Design','Archaeology'],correct:0},
  {text:'Which technology is listed on his About page?',choices:['Virtual reality','AI'],correct:1},
];
// Two pickups per lap, alternating sides. The first sits on a gentler bend.
const pickups=questions.map((_,i)=>({z:Math.floor(i/2)*LAP+(i%2?1050:300),lane:[-.45,.42,.42,-.42,-.42,.42][i],index:i}));
const fresh=()=>({distance:0,speed:0,lateral:0,time:0,steer:0,hit:0,boost:0,penalty:0,quiz:null,collected:new Set()});
const initialHud=()=>({speed:0,lap:1,time:0,place:4,off:false,boost:0,penalty:0});
const cars=[
  {offset:75,speed:148,lane:-.48,color:'#e28c49'},
  {offset:130,speed:163,lane:.47,color:'#da5557'},
  {offset:180,speed:177,lane:.03,color:'#d8c96a'},
];
function car(ctx,x,y,size,color,steer=0){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size/50,size/50);
  ctx.fillStyle='#172023';ctx.fillRect(-25,-1,50,4);
  ctx.fillStyle='#11171a';ctx.fillRect(-25,-15,8,18);ctx.fillRect(17,-15,8,18);
  ctx.fillStyle=color;ctx.fillRect(-23,-21,46,19);ctx.fillRect(-17,-30,34,11);ctx.fillRect(-20,-25,40,6);
  ctx.fillStyle='#253c45';ctx.fillRect(-13,-28,26,10);
  ctx.fillStyle='#a0b7b5';ctx.fillRect(-12+steer*2,-28,24,2);
  ctx.fillStyle='#dce8d8';ctx.fillRect(-23,-19,46,3);
  ctx.fillStyle='#932c37';ctx.fillRect(-20,-14,12,6);ctx.fillRect(8,-14,12,6);
  ctx.fillStyle='#fd7861';ctx.fillRect(-19,-14,10,3);ctx.fillRect(9,-14,10,3);
  ctx.fillStyle='#233235';ctx.fillRect(-20,-5,40,4);ctx.fillStyle='#eae5c6';ctx.fillRect(-6,-10,12,5);
  ctx.restore();
}
function tree(ctx,x,y,size){
  if(size<3)return;
  x=Math.round(x);y=Math.round(y);size=Math.round(size);
  ctx.fillStyle='#564f35';ctx.fillRect(x-size*.08,y-size*.44,size*.16,size*.44);
  ctx.fillStyle='#284e40';ctx.fillRect(x-size*.36,y-size*.75,size*.72,size*.45);
  ctx.fillRect(x-size*.22,y-size,size*.44,size*.4);
  ctx.fillStyle='#437a50';ctx.fillRect(x-size*.25,y-size*.8,size*.33,size*.35);
  ctx.fillRect(x-size*.14,y-size*.97,size*.21,size*.28);
}
function questionBox(ctx,x,y,size){
  if(size<3)return;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size/24,size/24);
  ctx.fillStyle='#302a23';ctx.fillRect(-14,-26,28,28);
  ctx.fillStyle='#a86a2f';ctx.fillRect(-12,-24,24,24);
  ctx.fillStyle='#e3bb56';ctx.fillRect(-10,-22,20,20);
  ctx.fillStyle='#f7e7a2';ctx.fillRect(-8,-20,16,2);ctx.fillRect(-8,-20,2,16);
  // Pixel question mark, not a font glyph.
  ctx.fillStyle='#523e26';ctx.fillRect(-4,-19,8,3);ctx.fillRect(3,-16,3,5);ctx.fillRect(-2,-12,6,3);ctx.fillRect(-2,-9,3,2);ctx.fillRect(-2,-5,3,3);
  ctx.restore();
}
function draw(ctx,s){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#849fbd';ctx.fillRect(0,0,W,HORIZON);
  ctx.fillStyle='#bacaac';ctx.fillRect(0,75,W,18);
  ctx.fillStyle='#e4d99c';ctx.fillRect(365,17,33,33);
  // Distant original pixel-art mountains and layered hills.
  const shift=Math.round(bend(s.distance)*.1);
  for(let layer=0;layer<2;layer++){
    ctx.fillStyle=layer?'#759882':'#687e99';
    ctx.beginPath();ctx.moveTo(0,HORIZON);
    for(let x=-24;x<=W+24;x+=16){
      const v=x+shift*(layer+.5);
      const y=(layer?75:59)-Math.abs(Math.sin(v*.018+layer)*Math.cos(v*.011))* (layer?17:29);
      ctx.lineTo(x,Math.round(y/4)*4);
    }
    ctx.lineTo(W,HORIZON);ctx.closePath();ctx.fill();
  }
  const project=(d)=>{
    const k=clamp(39/(d+20),.018,1.8);
    const y=HORIZON+101*k;
    const center=W/2+(bend(s.distance+d)-bend(s.distance)-s.lateral*ROAD_HALF)*k*173/ROAD_HALF;
    return {y,center,half:173*k,k};
  };
  // Inverse perspective sampled per screen row: only ~90 bands, no textures/WebGL.
  for(let y=HORIZON+1;y<H;y+=2){
    const k=(y-HORIZON)/101,dist=39/k-20;
    const z=s.distance+Math.max(0,dist),p=project(Math.max(0,dist));
    const i=Math.floor(z/9), stripe=i%2===0;
    ctx.fillStyle=stripe?'#69844b':'#718d51';ctx.fillRect(0,y,W,2);
    const half=173*k,center=p.center,r=half*.067;
    ctx.fillStyle=stripe?'#a74344':'#e1dcc2';ctx.fillRect(center-half-r,y,2*(half+r),2);
    ctx.fillStyle=stripe?'#42494b':'#454d50';ctx.fillRect(center-half,y,half*2,2);
    if(i%4<2){
      ctx.fillStyle='#d2cdaa';
      for(const lane of [-1/3,1/3])ctx.fillRect(center+half*lane-k,y,Math.max(1,2*k),2);
    }
    if(wrap(z,LAP)<4){
      for(let n=0;n<12;n++){ctx.fillStyle=(n+Math.floor(z/2))%2?'#e9e3cc':'#252b2a';ctx.fillRect(center-half+n*half/6,y,half/6+1,2);}
    }
  }
  // Objects ordered far to near to preserve occlusion.
  const objects=[];
  const start=Math.ceil((s.distance+6)/39)*39;
  for(let z=start;z<s.distance+340;z+=39){
    const p=project(z-s.distance),side=Math.floor(z/39)%2?1:-1;
    objects.push({d:z-s.distance,fn:()=>tree(ctx,p.center+side*p.half*1.48,p.y,p.k*54)});
  }
  cars.forEach(c=>{
    const absolute=c.offset+c.speed*s.time;
    const d=absolute-s.distance;
    if(d>5&&d<340){const p=project(d);objects.push({d,fn:()=>car(ctx,p.center+c.lane*p.half,p.y,50*p.k,c.color)});}
  });
  pickups.forEach(b=>{
    const d=b.z-s.distance;
    if(!s.collected.has(b.index)&&d>0&&d<340){const p=project(d);objects.push({d,fn:()=>questionBox(ctx,p.center+b.lane*p.half,p.y,30*p.k)});}
  });
  objects.sort((a,b)=>b.d-a.d).forEach(o=>o.fn());
  if(s.boost>0){ctx.fillStyle='#e6c361';ctx.fillRect(W/2-25,244,8,7);ctx.fillRect(W/2+17,244,8,7);ctx.fillStyle='#fff1b0';ctx.fillRect(W/2-23,246,4,7);ctx.fillRect(W/2+19,246,4,7);}
  const red=s.penalty>0&&(window.matchMedia('(prefers-reduced-motion: reduce)').matches||Math.floor(s.penalty*4)%2===1);
  car(ctx,W/2,244,79,red?'#d84e49':s.hit>0&&Math.floor(s.hit*14)%2?'#d7c1a2':'#85ad9c',s.steer);
}
function ArcadeRace({onExit}){
  const canvas=useRef(null),input=useRef({left:false,right:false,brake:false}),state=useRef(fresh()),mode=useRef('ready');
  const [stage,setStage]=useState('ready'),[hud,setHud]=useState(initialHud),[question,setQuestion]=useState(null);
  const [pressed,setPressed]=useState({});
  const stageTo=x=>{mode.current=x;setStage(x);input.current={left:false,right:false,brake:false};setPressed({});};
  function start(){state.current=fresh();setHud(initialHud());setQuestion(null);stageTo('running');}
  function answer(index){
    const s=state.current;
    if(mode.current!=='running'||!s.quiz)return;
    const correct=questions[s.quiz.index].correct===index;
    s.quiz=null;
    if(correct){s.boost=BOOST_TIME;s.penalty=0;s.speed=Math.max(s.speed,BOOST);}
    else{s.penalty=PENALTY_TIME;s.boost=0;s.speed=Math.min(s.speed,80);}
    input.current={left:false,right:false,brake:false};setPressed({});setQuestion(null);
    setHud(h=>({...h,speed:Math.round(s.speed),boost:s.boost,penalty:s.penalty}));
  }
  function togglePause(){if(mode.current==='running')stageTo('paused');else if(mode.current==='paused')stageTo('running');}
  const hold=(key,val)=>{input.current[key]=val;setPressed(p=>({...p,[key]:val}));};
  const touch=key=>({onPointerDown:e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);hold(key,true);},onPointerUp:()=>hold(key,false),onPointerCancel:()=>hold(key,false),onLostPointerCapture:()=>hold(key,false)});
  useEffect(()=>{
    const ctx=canvas.current.getContext('2d',{alpha:false});
    if(!ctx)return;
    ctx.imageSmoothingEnabled=false;
    let frame=0,last=0,lastHud=0;
    draw(ctx,state.current);
    const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowDown:'brake',s:'brake',S:'brake'};
    function key(e){
      if(mode.current==='running'&&state.current.quiz&&e.type==='keydown'&&!e.repeat&&['1','2'].includes(e.key)){e.preventDefault();answer(Number(e.key)-1);return;}
      const k=keyMap[e.key];
      if(k && mode.current==='running'){e.preventDefault();if(!state.current.quiz)input.current[k]=e.type==='keydown';return;}
      if(e.type==='keydown'&&!e.repeat&&e.key==='Escape'){
        if(mode.current==='running')stageTo('paused');else if(mode.current==='paused')stageTo('running');
      }
    }
    const pause=()=>{if(mode.current==='running')stageTo('paused');};
    const visibility=()=>{if(document.hidden)pause();};
    window.addEventListener('keydown',key);window.addEventListener('keyup',key);
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',visibility);
    function loop(now){
      const s=state.current,realDt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
      const dt=s.quiz?realDt*.12:realDt;
      if(mode.current==='running'){
        const i=input.current,oldDistance=s.distance;
        s.time+=dt;
        if(s.quiz){
          // All racers use the same slowed simulation clock. Hold the
          // player's lane while reading so the question does not punish them.
          s.steer=0;
          s.distance=Math.min(LAP*LAPS-1,s.distance+s.speed*dt);
        }else{
          s.steer=Number(i.right)-Number(i.left);
          const off=Math.abs(s.lateral)>.82;
          const desired=i.brake?55:off?58:s.penalty>0?80:s.boost>0?BOOST:MAX;
          const boosted=s.boost>0;
          s.speed=clamp(s.speed+clamp(desired-s.speed,-150*dt,boosted?180*dt:75*dt),0,BOOST);
          const nextDistance=s.distance+s.speed*dt;
          const curveDisplacement=(bend(nextDistance)-bend(s.distance))/ROAD_HALF;
          const steeringRate=2.7+.85*s.speed/MAX;
          s.lateral=clamp(s.lateral+s.steer*dt*steeringRate-curveDisplacement,-1.55,1.55);
          s.distance=nextDistance;
          s.hit=Math.max(0,s.hit-dt);s.boost=Math.max(0,s.boost-dt);s.penalty=Math.max(0,s.penalty-dt);
          if(s.hit===0)for(const c of cars){
            const d=c.offset+c.speed*s.time-s.distance;
            if(d>0&&d<13&&Math.abs(c.lane-s.lateral)<.26){s.speed*=.58;s.hit=.7;break;}
          }
          for(const box of pickups){
            if(!s.collected.has(box.index)&&oldDistance<=box.z&&s.distance>=box.z-7&&Math.abs(s.lateral-box.lane)<.32){
              s.collected.add(box.index);s.quiz={index:box.index};setQuestion(box.index);
              input.current={left:false,right:false,brake:false};setPressed({});break;
            }
          }
          if(s.distance>=LAP*LAPS){s.distance=LAP*LAPS;stageTo('finished');}
        }
        if(now-lastHud>100 || mode.current==='finished'){
          setHud({speed:Math.round(s.speed),lap:Math.min(LAPS,Math.floor(s.distance/LAP)+1),time:s.time,place:1+cars.filter(c=>c.offset+c.speed*s.time>s.distance).length,off:Math.abs(s.lateral)>.82,boost:s.boost,penalty:s.penalty});
          lastHud=now;
        }
      }
      draw(ctx,s);
      if(mode.current==='running')frame=requestAnimationFrame(loop);
    }
    if(stage==='running')frame=requestAnimationFrame(loop);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',visibility);};
  },[stage]);
  useEffect(()=>{window.scrollTo(0,0);},[]);
  const activeQuestion=question==null?null:questions[question];
  const time=hud.time.toFixed(1).padStart(4,'0'),place=['','1st','2nd','3rd','4th'][hud.place];
  return <main className="arcade-race">
    <header className="race-header"><button onClick={onExit} className="race-back">← Garage</button><span>MB / ARCADE</span><span>01 — CONCEPT GT</span></header>
    <section className="race-console" aria-label="Retro arcade racing game">
      <div className="race-title"><div><p>THE GARAGE PRESENTS</p><h1>Overlook Circuit</h1></div><span>3 LAPS / GT CLASS</span></div>
      <div className="race-screen">
        <canvas ref={canvas} width={W} height={H} aria-label="Pixel-art racing circuit"/>
        <div className="race-hud"><div><small>SPD</small> <b>{String(hud.speed).padStart(3,'0')}</b><small>KM/H</small></div><div><small>LAP</small> <b>{hud.lap}/{LAPS}</b></div><div><small>POS</small> <b>{place}</b></div><div><small>TIME</small> <b>{time}</b></div></div>
        {stage==='running'&&!activeQuestion&&(hud.penalty>0?<span className="race-offroad race-penalty">WRONG ANSWER · SLOW DOWN</span>:hud.boost>0?<span className="race-offroad race-boost">BOOST · {hud.boost.toFixed(1)}s</span>:hud.off?<span className="race-offroad">OFF ROAD</span>:null)}
        {stage==='running'&&activeQuestion&&<div className="race-overlay race-quiz-overlay"><div className="race-overlay-panel race-quiz-panel" role="group" aria-label="Trivia question">
          <p>QUESTION BOX · SLOW MOTION</p>
          <h2>{activeQuestion.text}</h2>
          <div className="race-quiz-options">{activeQuestion.choices.map((choice,i)=><button key={choice} onClick={()=>answer(i)}><small>{i+1}.</small> {choice}</button>)}</div>
          <span>Correct answer = 2s boost</span>
        </div></div>}
        {stage!=='running'&&<div className="race-overlay"><div className="race-overlay-panel">
          <p>{stage==='finished'?'CHECKERED FLAG':stage==='paused'?'RACE PAUSED':'3-LAP ARCADE RACE'}</p>
          <h2>{stage==='finished'?place+' Place':stage==='paused'?'Paused':'Ready?'}</h2>
          <span>{stage==='finished'?'Time: '+time+' seconds':stage==='paused'?'Take a breather.':'Steer through the bends, pass rivals and collect ? boxes for boosts.'}</span>
          <button onClick={stage==='paused'?togglePause:start}>{stage==='finished'?'Race again':stage==='paused'?'Resume':'Start race'}</button>
        </div></div>}
      </div>
      <div className="race-control-bar">
        <div className="race-steering"><button aria-label="Steer left" className={pressed.left?'held':''} {...touch('left')}>◀</button><button aria-label="Steer right" className={pressed.right?'held':''} {...touch('right')}>▶</button></div>
        <div className="race-key-help">← → STEER<br/>↓ BRAKE · AUTO THROTTLE</div>
        <div className="race-actions"><button aria-label="Brake" className={pressed.brake?'held':''} {...touch('brake')}>BRAKE</button><button onClick={togglePause} disabled={!['running','paused'].includes(stage)} aria-label={stage==='paused'?'Resume race':'Pause race'}>{<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{stage==='paused'?<path d="M8 4l12 8-12 8z" fill="currentColor"/>:<><rect x="5" y="4" width="5" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1" fill="currentColor"/></>}</svg>}</button></div>
      </div>
    </section>
  </main>;
}
export default ArcadeRace;
