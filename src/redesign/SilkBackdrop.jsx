import React from 'react';
import RippleDistortion from './RippleDistortion';
import silk from '../assets/images/CharcoalSilk.webp';

// Render the React Bits effect only on this decorative background layer.
// The name, TM, and navigation remain independent, sharp DOM elements.
export default function SilkBackdrop({ paused }) {
  return <div className="silk-layer" aria-hidden="true">
    <RippleDistortion src={silk} style={{backgroundImage:'url('+silk+')',backgroundSize:'cover',backgroundPosition:'center'}}
      enabled={!paused} brushSize={175} strength={0.27} swirl={1} rings={4}
      spread={5} fade={3.8} spacing={10} glint={0.11} highlightColor="#a8a8a8"
      grayscale tintAmount={0} dispersion={0} quality="medium"/>
  </div>;
}
