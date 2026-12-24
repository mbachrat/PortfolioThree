import React,{useCallback,useState} from 'react';
import PixelTrail from './PixelTrail';
import PixelTrail2D from './PixelTrail2D';

// Matthew's supplied React Bits usage example, unchanged.
const config={gridSize:120,trailSize:.07,maxAge:700,interpolate:1.3,color:'#94a3b8',gap:.23,decay:'dither',flow:.2,sparkle:.25,glow:.2,clickBurst:true,trailColor:'#9eccff',gooeyFilter:false};
export default function PixelTrailBackdrop({paused}) {
  const [fallback,setFallback]=useState(false);
  const useFallback=useCallback(()=>setFallback(true),[]);
  if(paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  return <div className="pixel-trail-layer" aria-hidden="true">
    {fallback?<PixelTrail2D {...config}/>:<PixelTrail {...config} onFallback={useFallback}/>}
  </div>;
}
