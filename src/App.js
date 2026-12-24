import './App.css';
import { Route, Routes } from 'react-router-dom';
import React, { lazy, Suspense } from 'react';
import Redesign from './redesign/Redesign';

// The original portfolio includes a 3D scene. Download its code only when
// someone actually opens that archive, keeping the current site lightweight.
const LegacyArchive = lazy(() => import('./LegacyArchive'));

function App() {
  const legacy = <Suspense fallback={<div aria-label="Loading archive" style={{ minHeight: '100vh', background: '#1d1d1d' }} />}><LegacyArchive /></Suspense>;
  return (
    <Routes>
      <Route path='/archive/history' element={legacy}/>
      <Route path='/archive/2022' element={legacy}/>
      <Route path='*' element={<Redesign/>}/>
    </Routes>
  );
}

export default App;
