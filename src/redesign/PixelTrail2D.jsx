import React,{useEffect,useRef} from 'react';

// Canvas fallback for the same square/dither trail on devices without WebGL2.
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const rgb=hex=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16));

export default function PixelTrail2D({gridSize=120,trailSize=.07,maxAge=700,interpolate=1.3,color='#94a3b8',trailColor='#9eccff',gap=.23,flow=.2,sparkle=.25,glow=.2,clickBurst=true}) {
 const ref=useRef(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d');
  if(!ctx)return;
  const fresh=rgb(color),old=rgb(trailColor),points=[];
  let width=0,height=0,cell=0,columns=0,rows=0,values,ages,raf=0,last=0,prior=null,rect;
  const resize=()=>{
    rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;cell=Math.max(width,height)/gridSize;
    columns=Math.ceil(width/cell);rows=Math.ceil(height/cell);
    const ratio=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(2500000/Math.max(1,width*height)));
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
    values=new Float32Array(columns*rows);ages=new Float32Array(columns*rows);
  };
  const push=(x,y,time,force,vx=0,vy=0)=>points.push({x,y,time,force,vx,vy});
  const wake=()=>{if(!raf)raf=requestAnimationFrame(render);};
  const move=e=>{
   if(e.pointerType==='touch')return;
   const x=e.clientX-rect.left,y=e.clientY-rect.top,t=performance.now();
   if(x<0||y<0||x>width||y>height)return;
   if(prior&&Math.hypot(x-prior.x,y-prior.y)<1)return;
   const radius=Math.max(width,height)*trailSize;
   if(prior&&t-prior.time<maxAge){
    const dx=x-prior.x,dy=y-prior.y,dt=Math.max(.008,(t-prior.time)/1000);
    const distance=Math.hypot(dx,dy),force=Math.max(.45,Math.min(1,distance/radius*2.2+.45));
    const count=Math.min(18,Math.max(1,Math.ceil(distance/(radius*.5/interpolate))));
    for(let i=1;i<=count;i++)push(prior.x+dx*i/count,prior.y+dy*i/count,t,force,dx/dt*flow*.3,dy/dt*flow*.3);
   }else push(x,y,t,.75);
   prior={x,y,time:t};
   if(points.length>250)points.splice(0,points.length-250);
   wake();
  };
  const down=e=>{
   if(!clickBurst)return;
   const x=e.clientX-rect.left,y=e.clientY-rect.top,t=performance.now();
   if(x<0||y<0||x>width||y>height)return;
   const side=Math.max(width,height);
   for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2;const speed=side*(.35+Math.random()*.25);
    push(x,y,t,1,Math.cos(a)*speed,Math.sin(a)*speed);
   }
   wake();
  };
  function render(now){
   raf=0;const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;
   ctx.clearRect(0,0,width,height);
   if(!values)return;
   values.fill(0);ages.fill(0);
   let left=columns,right=-1,top=rows,bottom=-1;
   const drag=Math.exp(-3*dt);
   for(let i=points.length-1;i>=0;i--){
    const p=points[i],age=(now-p.time)/maxAge;
    if(age>=1){points.splice(i,1);continue;}
    const life=age<.3?age/.3:1-(age-.3)/.7;
    const radius=Math.max(width,height)*trailSize*life*p.force;
    if(radius<2)continue;
    p.vx*=drag;p.vy*=drag;p.x+=p.vx*dt;p.y+=p.vy*dt;
    const minX=Math.max(0,Math.floor((p.x-radius)/cell)),maxX=Math.min(columns-1,Math.ceil((p.x+radius)/cell));
    const minY=Math.max(0,Math.floor((p.y-radius)/cell)),maxY=Math.min(rows-1,Math.ceil((p.y+radius)/cell));
    left=Math.min(left,minX);right=Math.max(right,maxX);top=Math.min(top,minY);bottom=Math.max(bottom,maxY);
    const invRadius=1/radius,radiusSquared=radius*radius;
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
     const dx=(x+.5)*cell-p.x,dy=(y+.5)*cell-p.y,d2=dx*dx+dy*dy;
     if(d2>=radiusSquared)continue;
     const distance=Math.sqrt(d2)*invRadius;
     const stamp=.2*(1-smooth(.25,1,distance)),idx=y*columns+x;
     values[idx]=1-(1-values[idx])*(1-stamp);
     ages[idx]=Math.max(ages[idx],1-age);
    }
   }
   const padding=gap*cell*.5,side=cell-2*padding,tick=Math.floor(now/72);
   ctx.shadowColor='rgba(158,204,255,'+glow*.32+')';
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const i=y*columns+x;
    let v=values[i];if(v<=.003)continue;
    const hash=((Math.sin(x*127.1+y*311.7+tick*73.53)*43758.5453)%1+1)%1;
    if(hash<sparkle*(1-v)*.35)v=Math.max(v,.85);
    else if(hash>1-sparkle*(1-v)*.5)v=0;
    if(v*2.2<=(bayer[(y&3)*4+(x&3)]+.5)/16)continue;
    const mix=smooth(.05,.95,ages[i]),shade=.55+.45*smooth(.3,.75,v);
    const channel=j=>Math.round((old[j]+(fresh[j]-old[j])*mix)*shade);
    ctx.fillStyle='rgb('+channel(0)+','+channel(1)+','+channel(2)+')';
    if(glow>0&&v>.45){ctx.shadowBlur=cell*.24;}else ctx.shadowBlur=0;
    ctx.fillRect(x*cell+padding,y*cell+padding,side,side);
    ctx.shadowBlur=0;
    ctx.fillStyle='rgba(255,255,255,'+(v*.15)+')';
    ctx.fillRect(x*cell+padding,y*cell+padding,side,Math.max(.7,side*.10));
   }
   if(points.length)wake();else last=0;
  }
  resize();
  window.addEventListener('resize',resize);
  window.addEventListener('pointermove',move,{passive:true});
  // Mouse-only preview bridges can deliver mousemove rather than pointermove.
  window.addEventListener('mousemove',move,{passive:true});
  window.addEventListener('pointerdown',down,{passive:true});
  return ()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);window.removeEventListener('mousemove',move);window.removeEventListener('pointerdown',down);};
 },[gridSize,trailSize,maxAge,interpolate,color,trailColor,gap,flow,sparkle,glow,clickBurst]);
 return <canvas ref={ref} className="pixel-trail-fallback" aria-hidden="true"/>;
}
