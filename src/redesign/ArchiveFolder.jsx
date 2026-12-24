import React, {useEffect,useMemo,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import Folder from './Folder';

export default function ArchiveFolder({archives}) {
  const navigate=useNavigate();
  const [open,setOpen]=useState(false);
  const [size,setSize]=useState(()=>Math.min(2.1,Math.max(.62,(window.innerWidth-42)/375),(window.innerHeight-150)/280));
  useEffect(()=>{
    const resize=()=>setSize(Math.min(2.1,Math.max(.62,(window.innerWidth-42)/375),(window.innerHeight-150)/280));
    window.addEventListener('resize',resize);
    return ()=>window.removeEventListener('resize',resize);
  },[]);
  const items=useMemo(()=>archives.map((archive,index)=>({
    title: archive.name+' – '+archive.date,
    content: <div className="archive-file-card">
      <span className="archive-file-heading">{archive.name}</span>
      <img src={archive.image} alt={archive.name+' website preview'} draggable={false}/>
      <span className="archive-file-date">{archive.date}</span>
      <span className="archive-file-number">0{index+1}.</span>
    </div>
  })),[archives]);
  const select=(_,index)=>{
    const archive=archives[index];
    if(!archive)return;
    if(archive.url.startsWith('/')) navigate(archive.url);
    else window.open(archive.url,'_blank','noopener,noreferrer');
  };
  return <section className="archive-folder-area" aria-label="Previous website designs">
    <Folder items={items} label="PRE-AI" mode="flap" variant="solid" color="#F3CE63" paperColor="#F6F4EB"
      tabPosition="left" layout="spread" size={size} openOn="click" open={open} onOpenChange={setOpen} onItemClick={select}
      draggable={false} zoomOnClick={false} peek={true} intro={false} tilt={.4} bounce={.28}
      speed={.85} closeOnOutsideClick theme="light" className="portfolio-archive-folder"/>
    <p className="archive-folder-caption" aria-live="polite">{open?'Select a website':'Click the folder to open'}</p>
  </section>;
}
