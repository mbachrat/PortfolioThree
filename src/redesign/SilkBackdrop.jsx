import React,{useState,useCallback} from 'react';
import RippleDistortion from './RippleDistortion';
import CanvasRipple from './CanvasRipple';
import silk from '../assets/images/CharcoalSilk.webp';

// Render the React Bits effect only on this decorative background layer.
// The name, TM, and navigation remain independent, sharp DOM elements.
export default function SilkBackdrop({ paused }) {
  const [fallback,setFallback]=useState(false);
  const useFallback=useCallback(()=>setFallback(true),[]);
  return <div className="silk-layer" aria-hidden="true" style={{backgroundImage:'url('+silk+')',backgroundSize:'cover',backgroundPosition:'center'}}>
    {fallback ? <CanvasRipple src={silk} paused={paused}/> : <RippleDistortion onFallback={useFallback} src={silk} style={{backgroundImage:'url('+silk+')',backgroundSize:'cover',backgroundPosition:'center'}}
      enabled={!paused} brushSize={175} strength={0.20} swirl={1} rings={4}
      spread={5} fade={3.8} spacing={10} glint={0.085} highlightColor="#a8a8a8"
      grayscale tintAmount={0} dispersion={0} quality="medium"/>}
  </div>;
}
