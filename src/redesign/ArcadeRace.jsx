import React, {useCallback,useEffect,useRef,useState} from 'react';
import './ArcadeRace.css';
import ArcadeVictory from './ArcadeVictory';
import {tracks,drawSky,drawRoad,roadside} from './ArcadeTracks';
import {raceSprites,drawPlayer,drawRival} from './ArcadeCars';
import {readWorldRecords,submitWorldRecord,recordDate} from './ArcadeLeaderboard';
import {readBestTimes,saveBestTimes,rivalsDistance,createRivals,playerPlace,questionBox,updateDrivingEffects,drawSmoke,drawSpeedLines} from './ArcadeEffects';

const W=480,H=270, LAP=1500, LAPS=3, MAX=200;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Alternating sweeps and tighter S-bends; shared path for steering and projection.
const ROAD_HALF=145;
const BOOST=265, BOOST_TIME=2, PENALTY_TIME=1, QUIZ_TIME=4, QUIZ_REVEAL_TIME=.7;
const questions=[
  {text:'What kind of engineering did Matthew study?',choices:['Mechanical engineering','Civil engineering'],correct:0},
  {text:'What is Matthew currently building?',choices:['Morning Club','Other Sunday'],correct:1},
  {text:'Where is Matthew employed?',choices:['EllisDon','WSP'],correct:0},
  {text:'Which sport is listed as an interest?',choices:['Sailing','Skiing'],correct:1},
  {text:'What does Matthew have an interest in?',choices:['Design','Archaeology'],correct:0},
  {text:'Which technology is listed on his About page?',choices:['Virtual reality','AI'],correct:1},
];
// Two pickups per lap, alternating sides. The first sits on a gentler bend.
const pickups=questions.map((_,i)=>({z:Math.floor(i/2)*LAP+(i%2?1050:300),lane:[-.10,.42,.42,-.42,-.42,.42][i],index:i}));
const trackPickups={overlook:pickups,desert:pickups,space:pickups.map((b,i)=>i===0?{...b,lane:.50}:b)};
const fresh=(track='overlook',racing=false)=>({track,rivals:createRivals(LAP*LAPS,racing?Math.random:null),distance:0,speed:0,lateral:.35,time:0,steer:0,hit:0,boost:0,penalty:0,quiz:null,collected:new Set(),countdown:3,go:0,bank:0,smoke:[],smokeCarry:0,smokeSerial:0});
const initialHud=()=>({speed:0,lap:1,time:0,place:4,off:false,boost:0,penalty:0,go:false});
function draw(ctx,s){
  // Keep a fixed low-res width, but adapt the camera to the screen aspect
  // without stretching the sprites or cropping the driving lanes.
  const scale=ctx.canvas.width/W,H=ctx.canvas.height/scale,HORIZON=Math.round(H*(H>W ? .31 : .337));
  const playerY=Math.round(H*(H>W ? .84 : .904)),playerSize=H>W?104:79;
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);
  ctx.save();
  if(Math.abs(s.bank)>.001){ctx.translate(W/2,H/2);ctx.rotate(s.bank);ctx.scale(1.05,1.05);ctx.translate(-W/2,-H/2);}
  const palette=tracks[s.track],bend=palette.bend,origin=bend(s.distance);
  drawSky(ctx,s.track,s,W,HORIZON);
  const project=(d)=>{
    const k=clamp(39/(d+20),.018,1.8);
    const y=HORIZON+(H-HORIZON)/1.77*k;
    const center=W/2+(bend(s.distance+d)-origin-s.lateral*ROAD_HALF)*k*173/ROAD_HALF;
    return {y,center,half:173*k,k};
  };
  drawRoad(ctx,s.track,s.distance,project,W,H,HORIZON);
  // Objects ordered far to near to preserve occlusion.
  const objects=[];
  const start=Math.ceil((s.distance+6)/39)*39;
  for(let z=start;z<s.distance+340;z+=39){
    const p=project(z-s.distance),side=Math.floor(z/39)%2?1:-1;
    objects.push({d:z-s.distance,fn:()=>roadside(ctx,s.track,p.center+side*p.half*1.48,p.y,p.k*67,z-s.distance,Math.floor(z/39))});
  }
  s.rivals.forEach(c=>{
    const absolute=rivalsDistance(c,s.time);
    const d=absolute-s.distance;
    if(d>5&&d<340){const p=project(d);objects.push({d,fn:()=>drawRival(ctx,p.center+c.lane*p.half,p.y,50*p.k,c.model)});}
  });
  trackPickups[s.track].forEach(b=>{
    const d=b.z-s.distance;
    if(!s.collected.has(b.index)&&d>0&&d<340){const p=project(d);objects.push({d,fn:()=>questionBox(ctx,p.center+b.lane*p.half,p.y,30*p.k)});}
  });
  objects.sort((a,b)=>b.d-a.d).forEach(o=>o.fn());
  ctx.restore();
  drawSpeedLines(ctx,s,W,H);ctx.save();ctx.translate(W/2,playerY);ctx.scale(playerSize/79,playerSize/79);ctx.translate(-W/2,-244);drawSmoke(ctx,s);
  if(s.boost>0){ctx.fillStyle='#e6c361';ctx.fillRect(W/2-25,244,8,7);ctx.fillRect(W/2+17,244,8,7);ctx.fillStyle='#fff1b0';ctx.fillRect(W/2-23,246,4,7);ctx.fillRect(W/2+19,246,4,7);}
  const red=s.penalty>0&&(window.matchMedia('(prefers-reduced-motion: reduce)').matches||Math.floor(s.penalty*4)%2===1);
  drawPlayer(ctx,W/2,244,79,red,s.hit>0&&Math.floor(s.hit*14)%2,s.steer);ctx.restore();
}
function MapPreview({track}){
  const ref=useRef(null);
  useEffect(()=>{
    const ctx=ref.current.getContext('2d',{alpha:false});
    if(!ctx)return;
    ctx.imageSmoothingEnabled=false;
    const sample=fresh(track);sample.distance=165;sample.lateral=0;
    const render=()=>draw(ctx,sample);
    render();raceSprites.forEach(sprite=>sprite.addEventListener('load',render));
    return()=>raceSprites.forEach(sprite=>sprite.removeEventListener('load',render));
  },[track]);
  return <canvas className="race-map-preview" width={W} height={H} ref={ref} aria-hidden="true"/>;
}
function ArcadeRace({onExit}){
  const canvas=useRef(null),joystick=useRef(null),pointer=useRef(null),input=useRef({left:false,right:false,brake:false,analog:0}),state=useRef(null),mode=useRef('ready'),resumeMode=useRef('running'),bestRef=useRef(null);
  if(state.current===null)state.current=fresh();
  if(bestRef.current===null)bestRef.current=readBestTimes();
  const [trackId,setTrackId]=useState('overlook'),[victoryOpen,setVictoryOpen]=useState(false),[winner,setWinner]=useState('bmw');
  const [stage,setStage]=useState('ready'),[hud,setHud]=useState(initialHud),[question,setQuestion]=useState(null),[quizTime,setQuizTime]=useState(QUIZ_TIME),[quizReveal,setQuizReveal]=useState(false);
  const [worldRecords,setWorldRecords]=useState({}),[onlineStatus,setOnlineStatus]=useState('loading'),[newWorldRecord,setNewWorldRecord]=useState(false);
  const [countdown,setCountdown]=useState(3),[bestTimes,setBestTimes]=useState(bestRef.current),[newRecord,setNewRecord]=useState(false);
  const updateStick=useCallback(value=>{
    if(joystick.current){
      joystick.current.style.setProperty('--stick-offset',value*68+'%');
      joystick.current.setAttribute('aria-valuenow',String(Math.round(value*100)));
    }
  },[]);
  const resetKeys=useCallback(()=>{input.current.left=false;input.current.right=false;input.current.brake=false;},[]);
  const resetInput=useCallback(()=>{pointer.current=null;input.current={left:false,right:false,brake:false,analog:0};updateStick(0);},[updateStick]);
  const stageTo=useCallback(x=>{
    // Keep the same captured touch across the starting countdown.
    if(!(mode.current==='countdown'&&x==='running'))resetInput();
    mode.current=x;setStage(x);
  },[resetInput]);
  function start(){setVictoryOpen(false);state.current=fresh(trackId,true);setHud(initialHud());setQuestion(null);setQuizReveal(false);setCountdown(3);setNewRecord(false);setNewWorldRecord(false);stageTo('instructions');}
  function chooseTrack(id){setVictoryOpen(false);state.current=fresh(id);setTrackId(id);setHud(initialHud());setQuestion(null);setQuizReveal(false);setNewRecord(false);setNewWorldRecord(false);stageTo('ready');}
  const answer=useCallback((index)=>{
    const s=state.current;
    if(mode.current!=='running'||!s.quiz||s.quiz.remaining<=0)return;
    const correct=questions[s.quiz.index].correct===index;
    s.quiz=null;
    if(correct){s.boost=BOOST_TIME;s.penalty=0;s.speed=Math.max(s.speed,BOOST);}
    else{s.penalty=PENALTY_TIME;s.boost=0;s.speed=Math.min(s.speed,80);}
    resetKeys();setQuestion(null);setQuizTime(0);setQuizReveal(false);
    setHud(h=>({...h,speed:Math.round(s.speed),boost:s.boost,penalty:s.penalty}));
  },[resetKeys]);
  const togglePause=useCallback(()=>{
    if(mode.current==='running'||mode.current==='countdown'){resumeMode.current=mode.current;stageTo('paused');}
    else if(mode.current==='paused')stageTo(resumeMode.current);
  },[stageTo]);
  const finish=useCallback(s=>{
    const previous=bestRef.current[s.track];
    if(!previous||s.time<previous){
      const next={...bestRef.current,[s.track]:s.time};bestRef.current=next;
      saveBestTimes(next);setBestTimes(next);setNewRecord(true);
    }else setNewRecord(false);
    // Use the same standings as the HUD, and identify the real leading
    // rival if the player did not win. Every finish gets a celebration.
    const ahead=s.rivals.filter(c=>c.finishTime<s.time)
      .sort((a,b)=>a.finishTime-b.finishTime);
    setWinner(ahead[0]?.model||'bmw');setVictoryOpen(true);
    stageTo('finished');
    // Submit only actual completed races; local bests remain available offline.
    submitWorldRecord(s.track,s.time).then(({records,newRecord})=>{
      setWorldRecords(records);setOnlineStatus('ready');
      if(mode.current==='finished'&&state.current===s)setNewWorldRecord(newRecord);
    }).catch(()=>setOnlineStatus('offline'));
  },[stageTo]);
  function moveStick(e){
    if(pointer.current!==e.pointerId||!['running','countdown'].includes(mode.current))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const raw=clamp((e.clientX-rect.left-rect.width/2)/(rect.width*.32),-1,1);
    const steer=Math.abs(raw)<.10?0:Math.sign(raw)*(Math.abs(raw)-.10)/.90;
    input.current.analog=steer;updateStick(raw);
  }
  function startStick(e){
    if(pointer.current!==null||!['running','countdown'].includes(mode.current))return;
    e.preventDefault();pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);moveStick(e);
  }
  function releaseStick(e){
    if(pointer.current!==e.pointerId)return;
    pointer.current=null;input.current.analog=0;updateStick(0);
  }
  useEffect(()=>{
    const ctx=canvas.current.getContext('2d',{alpha:false});
    if(!ctx)return;
    ctx.imageSmoothingEnabled=false;
    let frame=0,last=0,lastHud=0,lastQuizHud=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drawCurrent=()=>draw(ctx,state.current);
    const resize=()=>{
      const el=canvas.current;
      if(!el)return;
      const rect=el.getBoundingClientRect();
      if(rect.width>0&&rect.height>0){
        // Portrait fullscreen was drawing more than 500k pixels per frame
        // on a phone. Reduce the internal target, not the field of view.
        const width=rect.height>rect.width?360:W;
        const height=Math.round(clamp(W*rect.height/rect.width,165,1250)*width/W);
        if(el.width!==width||el.height!==height){el.width=width;el.height=height;ctx.imageSmoothingEnabled=false;}
      }
      drawCurrent();
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas.current);
    resize();raceSprites.forEach(sprite=>sprite.addEventListener('load',drawCurrent));
    const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowDown:'brake',s:'brake',S:'brake'};
    function key(e){
      if(mode.current==='running'&&state.current.quiz&&e.type==='keydown'&&!e.repeat&&['1','2'].includes(e.key)){e.preventDefault();answer(Number(e.key)-1);return;}
      const k=keyMap[e.key];
      if(k && mode.current==='running'){e.preventDefault();if(!state.current.quiz)input.current[k]=e.type==='keydown';return;}
      if(e.type==='keydown'&&!e.repeat&&e.key==='Escape'){
        togglePause();
      }
    }
    const pause=()=>{if(mode.current==='running'||mode.current==='countdown'){resumeMode.current=mode.current;stageTo('paused');}};
    const visibility=()=>{if(document.hidden)pause();};
    window.addEventListener('keydown',key);window.addEventListener('keyup',key);
    window.addEventListener('blur',pause);document.addEventListener('visibilitychange',visibility);
    function loop(now){
      const s=state.current,elapsed=Math.max(0,(now-(last||now))/1000),realDt=Math.min(.05,elapsed);last=now;
      const dt=s.quiz?realDt*.12:realDt;
      if(mode.current==='countdown'){
        s.countdown=Math.max(0,s.countdown-realDt);
        setCountdown(Math.max(1,Math.ceil(s.countdown)));
        if(s.countdown===0){s.go=.8;setHud(h=>({...h,go:true}));stageTo('running');}
      }
      if(mode.current==='running'){
        const i=input.current,oldDistance=s.distance;
        s.time+=dt;s.go=Math.max(0,s.go-dt);
        if(s.quiz){
          // All racers use the same slowed simulation clock. Hold the
          // player's lane while reading so the question does not punish them.
          s.steer=0;
          s.distance=Math.min(LAP*LAPS-1,s.distance+s.speed*dt);
          if(s.quiz.reveal!=null){
            s.quiz.reveal=Math.max(0,s.quiz.reveal-elapsed);
            if(s.quiz.reveal===0){
              // An unanswered timeout never grants an effect or penalty.
              s.quiz=null;setQuestion(null);setQuizReveal(false);
              resetKeys();
            }
          }else{
            s.quiz.remaining=Math.max(0,s.quiz.remaining-elapsed);
            if(s.quiz.remaining===0){
              s.quiz.reveal=QUIZ_REVEAL_TIME;setQuizTime(0);setQuizReveal(true);
            }else if(now-lastQuizHud>=60){
              setQuizTime(s.quiz.remaining);lastQuizHud=now;
            }
          }
        }else{
          s.steer=clamp(Number(i.right)-Number(i.left)+i.analog,-1,1);
          const off=Math.abs(s.lateral)>.82;
          const desired=i.brake?55:off?58:s.penalty>0?80:s.boost>0?BOOST:MAX;
          const boosted=s.boost>0;
          s.speed=clamp(s.speed+clamp(desired-s.speed,-150*dt,boosted?180*dt:75*dt),0,BOOST);
          const nextDistance=s.distance+s.speed*dt;
          const bend=tracks[s.track].bend;
          const curveDisplacement=(bend(nextDistance)-bend(s.distance))/ROAD_HALF;
          const steeringRate=2.7+.85*s.speed/MAX;
          s.lateral=clamp(s.lateral+s.steer*dt*steeringRate-curveDisplacement,-1.55,1.55);
          s.distance=nextDistance;
          s.hit=Math.max(0,s.hit-dt);s.boost=Math.max(0,s.boost-dt);s.penalty=Math.max(0,s.penalty-dt);
          if(s.hit===0)for(const c of s.rivals){
            const d=rivalsDistance(c,s.time)-s.distance;
            if(d>0&&d<13&&Math.abs(c.lane-s.lateral)<.26){s.speed*=.58;s.hit=.7;break;}
          }
          for(const box of trackPickups[s.track]){
            if(!s.collected.has(box.index)&&oldDistance<=box.z&&s.distance>=box.z-7&&Math.abs(s.lateral-box.lane)<.32){
              s.collected.add(box.index);s.quiz={index:box.index,remaining:QUIZ_TIME};setQuestion(box.index);setQuizTime(QUIZ_TIME);setQuizReveal(false);lastQuizHud=now;
              resetKeys();break;
            }
          }
          if(s.distance>=LAP*LAPS){s.distance=LAP*LAPS;finish(s);}
        }
        updateDrivingEffects(s,dt,!s.quiz&&i.brake,reduced);
        if(now-lastHud>100 || mode.current==='finished'){
          setHud({speed:Math.round(s.speed),lap:Math.min(LAPS,Math.floor(s.distance/LAP)+1),time:s.time,place:playerPlace(s.rivals,s.distance,s.time,LAP*LAPS),off:Math.abs(s.lateral)>.82,boost:s.boost,penalty:s.penalty,go:s.go>0});
          lastHud=now;
        }
      }
      if(mode.current==='running'||mode.current==='finished')draw(ctx,s);
      if(mode.current==='running'||mode.current==='countdown')frame=requestAnimationFrame(loop);
    }
    if(stage==='running'||stage==='countdown')frame=requestAnimationFrame(loop);
    return()=>{observer.disconnect();cancelAnimationFrame(frame);raceSprites.forEach(sprite=>sprite.removeEventListener('load',drawCurrent));window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',visibility);};
  },[stage,trackId,togglePause,finish,stageTo,resetKeys,answer]);
  useEffect(()=>{
    window.scrollTo(0,0);
    let active=true;
    const refresh=()=>readWorldRecords().then(records=>{if(active){setWorldRecords(records);setOnlineStatus('ready');}}).catch(()=>{if(active)setOnlineStatus('offline');});
    refresh();window.addEventListener('online',refresh);
    return()=>{active=false;window.removeEventListener('online',refresh);};
  },[trackId]);
  const activeQuestion=question==null?null:questions[question];
  const time=hud.time.toFixed(1).padStart(4,'0'),place=['','1st','2nd','3rd','4th'][hud.place];
  const menu=stage==='ready'||stage==='finished';
  const instructions=stage==='instructions';
  return <main className="arcade-race race-fullscreen">
    <section className="race-console" aria-label="Retro arcade racing game">
      <div className={'race-screen'+(menu?' race-menu-screen':'')}>
        <canvas ref={canvas} width={W} height={H} aria-label="Pixel-art racing circuit"/>
        {!menu&&!instructions&&<div className="race-hud"><div><small>SPD</small> <b>{String(hud.speed).padStart(3,'0')}</b><small>KM/H</small></div><div><small>LAP</small> <b>{hud.lap}/{LAPS}</b></div><div><small>POS</small> <b>{place}</b></div><div><small>TIME</small> <b>{time}</b></div></div>}
        {!menu&&!instructions&&<button className="race-pause-button" onClick={togglePause} aria-label={stage==='paused'?'Resume race':'Pause race'}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{stage==='paused'?<path d="M8 4l12 8-12 8z" fill="currentColor"/>:<><rect x="5" y="4" width="5" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1" fill="currentColor"/></>}</svg></button>}
        {(stage==='running'||stage==='countdown')&&<div ref={joystick} className="race-joystick" role="slider" aria-label="Steering joystick" aria-valuemin={-100} aria-valuemax={100} aria-valuenow={0} aria-orientation="horizontal" tabIndex={0} onPointerDown={startStick} onPointerMove={moveStick} onPointerUp={releaseStick} onPointerCancel={releaseStick} onLostPointerCapture={releaseStick}><span className="race-joystick-left" aria-hidden="true">‹</span><span className="race-joystick-right" aria-hidden="true">›</span><span className="race-joystick-thumb" style={{transform:'translate(calc(-50% + var(--stick-offset, 0%)),-50%)'}} aria-hidden="true"/></div>}
        {stage==='running'&&!activeQuestion&&(hud.penalty>0?<span className="race-offroad race-penalty">WRONG ANSWER · SLOW DOWN</span>:hud.boost>0?<span className="race-offroad race-boost">BOOST · {hud.boost.toFixed(1)}s</span>:hud.off?<span className="race-offroad">OFF ROAD</span>:null)}
        {stage==='running'&&activeQuestion&&<div className="race-overlay race-quiz-overlay"><div className="race-overlay-panel race-quiz-panel" role="group" aria-label="Trivia question">
          <p>QUESTION BOX · SLOW MOTION</p>
          <div className="race-quiz-timer-row"><div className="race-quiz-timer" role="progressbar" aria-label="Time remaining to answer" aria-valuemin={0} aria-valuemax={QUIZ_TIME} aria-valuenow={Math.round(quizTime*10)/10}><span className={quizTime<1?'urgent':''} style={{transform:'scaleX('+clamp(quizTime/QUIZ_TIME,0,1)+')'}}/></div><b>{quizTime.toFixed(1)}s</b></div>
          <h2>{activeQuestion.text}</h2>
          <div className="race-quiz-options">{activeQuestion.choices.map((choice,i)=><button key={choice} disabled={quizReveal} className={quizReveal?(i===activeQuestion.correct?'quiz-correct-reveal':'quiz-muted-reveal'):undefined} onPointerUp={e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){const r=e.currentTarget.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)answer(i);}}} onClick={()=>answer(i)}><small>{i+1}.</small> {choice}</button>)}</div>
          <span role={quizReveal?'status':undefined}>{quizReveal?'TIME UP · CORRECT ANSWER HIGHLIGHTED':'Correct answer = 2s boost'}</span>
        </div></div>}
        {instructions&&<div className="race-overlay race-instructions-overlay"><section className="race-overlay-panel race-instructions-panel" role="dialog" aria-modal="true" aria-labelledby="race-instructions-title">
          <p>DRIVER BRIEFING · {tracks[trackId].name}</p>
          <h2 id="race-instructions-title">How to race</h2>
          <div className="race-instructions-keyboard">
            <div className="race-keyboard-graphic" aria-label="Left and right arrow keys">
              <div><kbd>←</kbd><small>LEFT</small></div><div><kbd>→</kbd><small>RIGHT</small></div>
            </div>
            <p className="race-instructions-copy">Use the left and right arrow keys or A / D to steer.</p>
          </div>
          <div className="race-instructions-touch">
            <div className="race-control-preview" aria-hidden="true">
              <div className="race-control-preview-road"/><div className="race-control-preview-stick"><i>‹</i><b/><i>›</i></div>
              <span>STEERING STICK</span>
            </div>
            <p className="race-instructions-copy">Drag the joystick at the bottom left of the screen left or right to steer.</p>
          </div>
          <div className="race-auto-throttle"><strong>AUTO THROTTLE</strong><span>Your car accelerates automatically.</span></div>
          <button className="race-instructions-start" onClick={()=>stageTo('countdown')} autoFocus>Got it <span aria-hidden="true">→</span></button>
        </section></div>}
        {stage==='countdown'&&<div className="race-countdown" role="status" aria-label={'Race starts in '+countdown}>
          <div className="race-lights" aria-hidden="true">{[3,2,1].map(n=><i key={n} className={countdown<=n?'lit':''}/>)}</div><strong>{countdown}</strong><span>GET READY</span>
        </div>}
        {stage==='running'&&hud.go&&<div className="race-countdown race-go" role="status"><strong>GO!</strong></div>}
        {stage==='paused'&&<div className="race-overlay"><div className="race-overlay-panel">
          <p>RACE PAUSED</p><h2>Paused</h2><span>Take a breather.</span>
          <button onClick={togglePause}>Resume</button><button className="race-garage-action" onClick={onExit}>Back to garage</button>
        </div></div>}
        {stage==='finished'&&victoryOpen&&<ArcadeVictory track={trackId} winner={winner} place={place} time={time} worldRecord={worldRecords[trackId]} onlineStatus={onlineStatus} newWorldRecord={newWorldRecord} onContinue={()=>setVictoryOpen(false)} onExit={onExit}/>}
        {menu&&!victoryOpen&&<div className="race-menu-overlay"><section className="race-menu-panel" aria-label={stage==='finished'?'Race results and map selection':'Map selection'}>
          <div className="race-menu-heading"><div><p>MB / ARCADE · BMW M5</p><h1>{stage==='finished'?place+' Place':'Select circuit'}</h1></div><button className="race-menu-garage" onClick={onExit}>← Garage</button></div>
          {stage==='finished'?<div className="race-result-banner"><span>{newWorldRecord?'NEW WORLD RECORD':newRecord?'NEW PERSONAL BEST':'CHECKERED FLAG'}</span><strong>{time}s</strong><small>{tracks[trackId].name}</small></div>:<p className="race-menu-intro">CHOOSE YOUR TRACK · 3 LAPS</p>}
          <div className="race-menu-tracks" role="group" aria-label="Choose race map">
          {Object.entries(tracks).map(([id,track])=>{
            const record=worldRecords[id],local=onlineStatus==='offline'&&!record?bestTimes[id]:null;
            return <button key={id} type="button" aria-pressed={trackId===id} onClick={()=>chooseTrack(id)} className={'race-menu-track track-'+id}>
              <div className="race-map-media"><MapPreview track={id}/><span className="race-map-label">{track.label}<small>{track.terrain}</small></span></div>
              <div className="race-map-record"><span>{local?'LOCAL BEST':'WORLD RECORD'}</span><strong>{record?(record.timeMs/1000).toFixed(1)+'s':local?local.toFixed(1)+'s':onlineStatus==='loading'?'…':'—'}</strong><small>{record?recordDate(record.achievedAt):onlineStatus==='offline'?'OFFLINE':onlineStatus==='loading'?'CONNECTING':'BE THE FIRST'}</small></div>
            </button>;
          })}
          </div>
          <div className="race-menu-footer"><div><strong>{tracks[trackId].name}</strong><span className="race-key-help">← → STEER · ↓ BRAKE · AUTO THROTTLE</span><span className="race-touch-help">DRAG STICK TO STEER · AUTO THROTTLE</span></div><button className="race-menu-start" onClick={start}>{stage==='finished'?'Race again':'Start race'} <span aria-hidden="true">→</span></button></div>
        </section></div>}
      </div>
    </section>
  </main>;
}
export default ArcadeRace;
