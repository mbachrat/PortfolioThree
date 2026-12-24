import React, {useEffect,useRef} from 'react';

// Software version of the same displacement concept, for browsers without
// hardware-accelerated graphics (including remote browser previews).
const TAU = Math.PI*2;
const SIZE = 1024;
const brush = Float32Array.from({length:SIZE+1},(_,i)=>{
  const r=i/SIZE;
  return (Math.exp(-r*5)-Math.exp(-5))/(1-Math.exp(-5))*(.55+.45*Math.cos(Math.sqrt(r)*TAU*4));
});

export default function CanvasRipple({src,paused}) {
  const ref=useRef(null);
  useEffect(()=>{
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el=ref.current,ctx=el.getContext('2d',{alpha:false});
    if(!ctx) return;
    let cssW=1,cssH=1,w=1,h=1,source=null,output=null,field=null,frame=0,last=0;
    let lastX=-10000,lastY=-10000,dead=false;
    const waves=[];
    const image=new Image();
    const resize=()=>{
      cssW=el.clientWidth;cssH=el.clientHeight;
      if(!cssW || !cssH || !image.naturalWidth) return;
      const scale=Math.min(1,620/cssW,480/cssH,Math.sqrt(220000/(cssW*cssH)));
      w=Math.max(2,Math.round(cssW*scale));h=Math.max(2,Math.round(cssH*scale));
      el.width=w;el.height=h;
      const cover=Math.max(w/image.naturalWidth,h/image.naturalHeight);
      const dw=image.naturalWidth*cover,dh=image.naturalHeight*cover;
      ctx.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh);
      source=ctx.getImageData(0,0,w,h);
      output=ctx.createImageData(w,h);
      field=new Float32Array(w*h);
      el.style.opacity='1';
    };
    image.onload=()=>{if(!dead)resize();};
    image.src=src;
    const move=e=>{
      if(e.pointerType==='touch'||!source) return;
      const rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      if(x<0||y<0||x>cssW||y>cssH) return;
      if(Math.hypot(x-lastX,y-lastY)<10) return;
      lastX=x;lastY=y;
      waves.push({x:x/cssW,y:y/cssH,time:performance.now()});
      if(waves.length>28) waves.shift();
      if(!frame) frame=requestAnimationFrame(render);
    };
    function render(now){
      frame=0;
      if(!source||!field) return;
      if(now-last<30){frame=requestAnimationFrame(render);return;}
      last=now;
      field.fill(0);
      const active=[];
      for(const wave of waves){
        const age=(now-wave.time)/1000;
        const opacity=Math.exp(-age*Math.log(500)/3.2);
        if(opacity<.025)continue;
        active.push(wave);
        const growth=1.5+(6-1.5)*(1-Math.exp(-age*1.09));
        const radius=90*growth*.5*(w/cssW);
        const centerX=wave.x*w,centerY=wave.y*h;
        const minX=Math.max(0,Math.floor(centerX-radius)),maxX=Math.min(w-1,Math.ceil(centerX+radius));
        const minY=Math.max(0,Math.floor(centerY-radius)),maxY=Math.min(h-1,Math.ceil(centerY+radius));
        const inv=1/(radius*radius),amp=opacity*opacity;
        for(let y=minY;y<=maxY;y++){
          const yy=(y-centerY)*(y-centerY),row=y*w;
          for(let x=minX;x<=maxX;x++){
            const rr=((x-centerX)*(x-centerX)+yy)*inv;
            if(rr<1) field[row+x]+=brush[Math.min(SIZE,Math.floor(rr*SIZE))]*amp;
          }
        }
      }
      waves.length=0;waves.push(...active);
      if(!active.length){ctx.putImageData(source,0,0);return;}
      const original=source.data,pixels=output.data;
      pixels.set(original);
      const clamp=(n,max)=>Math.max(0,Math.min(n,max));
      for(let y=1;y<h-1;y++){
        for(let x=1;x<w-1;x++){
          const i=y*w+x,am=Math.min(1,field[i]);
          if(am<.0007)continue;
          const angle=am*TAU;
          // Same swirl-oriented sampling as the shader, with a soft edge highlight.
          const u=clamp(x+Math.sin(angle)*am*.20*w,w-1.001);
          const v=clamp(y-Math.cos(angle)*am*.20*h,h-1.001);
          const x0=Math.floor(u),y0=Math.floor(v),fx=u-x0,fy=v-y0;
          const ix=(y0*w+x0)*4,ix2=ix+w*4;
          const val=(original[ix]*(1-fx)+original[ix+4]*fx)*(1-fy)+(original[ix2]*(1-fx)+original[ix2+4]*fx)*fy;
          const ex=field[i+1]-field[i-1],ey=field[i+w]-field[i-w];
          const glint=Math.min(11,Math.max(-5,(-ex*.35-ey*.55)*320));
          const target=i*4,shade=Math.max(0,Math.min(255,val+glint));
          pixels[target]=shade;pixels[target+1]=shade;pixels[target+2]=shade;
        }
      }
      ctx.putImageData(output,0,0);
      frame=requestAnimationFrame(render);
    }
    window.addEventListener('resize',resize);
    window.addEventListener('pointermove',move,{passive:true});
    // Some streamed browser clients emit mouse events without PointerEvents.
    window.addEventListener('mousemove',move,{passive:true});
    return ()=>{
      dead=true;
      cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
      window.removeEventListener('pointermove',move);window.removeEventListener('mousemove',move);
    };
  },[src,paused]);
  return <canvas ref={ref} className="canvas-ripple-fallback" aria-hidden="true"/>;
}
