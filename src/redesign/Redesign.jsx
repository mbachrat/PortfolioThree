import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import otherSunday from '../assets/images/OS-preview.webp';
import smsLoops from '../assets/images/sms-preview.webp';
import hungryGoat from '../assets/images/THGP-preview.webp';
import webOne from '../assets/images/webOne-preview.webp';
import webTwo from '../assets/images/webTwo-preview.webp';
import webThree from '../assets/images/webThree-preview.webp';
import garage from '../assets/images/GarageBackground.webp';
import './Redesign.css';

const projects = [
  { name: 'Other Sunday', type: 'Email list / Web app', year: '2023', description: 'An email list for a creative clothing and events brand.', stack: 'Next.js · TypeScript · Tailwind · PostgreSQL', image: otherSunday, url: 'https://osweb-sigma.vercel.app/', overview: 'https://osweb-sigma.vercel.app/' },
  { name: 'The Hungry Goat Pizza', type: 'Online store', year: '2023', description: 'An online reservation experience for a local pizza business.', stack: 'Next.js · TypeScript · Tailwind · PostgreSQL · Firebase', image: hungryGoat, url: 'https://www.thehungrygoatpizza.com/', overview: 'https://dribbble.com/shots/22361602-THE-GOAT-PIZZA' },
  { name: 'SMS Loops', type: 'Web app', year: '2023', description: 'An application that helps companies create referral campaigns using text messages.', stack: 'React · TypeScript · Tailwind · Node.js · Gatsby · PostgreSQL', image: smsLoops, url: 'https://smsloops.com/', overview: 'https://fern-plough-8c1.notion.site/SMS-LOOPS-OVERVIEW-6cb7f40519e84beaad1165bc7eea1635' },
];

const archives = [
  { name: 'Website 1.0', date: 'February 2022', image: webOne, url: 'https://mbachrat.github.io/react-deploy/' },
  { name: 'Website 2.0', date: 'August 2022', image: webTwo, url: 'https://mbachrat.github.io/websitetwo/' },
  { name: 'Website 3.0', date: 'October 2022', image: webThree, url: '/archive/2022' },
];

function Ripples({ paused }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    let width, height, frame, last = 0;
    const rings = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = el.clientWidth; height = el.clientHeight;
      el.width = width * dpr; el.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const move = e => {
      if (performance.now() - last < 56) return;
      last = performance.now();
      rings.push({ x: e.clientX, y: e.clientY, start: last });
      if (rings.length > 28) rings.shift();
      if (!frame) frame = requestAnimationFrame(draw);
    };
    function draw(now) {
      ctx.clearRect(0, 0, width, height);
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i], t = (now-r.start)/1550;
        if (t >= 1) { rings.splice(i,1); continue; }
        const radius = 8 + t * 125;
        const alpha = (1-t)*(1-t);
        for (let j=0;j<2;j++) {
          ctx.beginPath();ctx.arc(r.x,r.y,radius + j*7,0,Math.PI*2);
          ctx.strokeStyle = j ? 'rgba(0,0,0,' + (0.13*alpha) + ')' : 'rgba(255,255,255,' + (0.052*alpha) + ')';
          ctx.lineWidth=1.8;ctx.stroke();
        }
      }
      frame = rings.length ? requestAnimationFrame(draw) : null;
    }
    resize();
    window.addEventListener('resize',resize);
    window.addEventListener('pointermove',move,{passive:true});
    return () => { window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);cancelAnimationFrame(frame);ctx.clearRect(0,0,width,height); };
  }, [paused]);
  return <canvas ref={canvas} className="ripple-canvas" aria-hidden="true" />;
}

function Splash() {
  const navigate = useNavigate();
  const [entering, setEntering] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const enter = () => {
    if (entering) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { navigate('/about', { state: { fromSplash: true } }); return; }
    setEntering(true);
    timer.current = setTimeout(() => navigate('/about', { state: { fromSplash: true } }), 1050);
  };
  return <main className={'splash' + (entering ? ' entering' : '')}>
    <Ripples paused={entering}/>
    <button className="wordmark" onClick={enter} aria-label="Enter Matthew Bachraty's portfolio">
      {/* Replace this placeholder with Matthew's custom SVG when ready. */}
      <span className="wordmark-text">Matthew Bachraty</span><sup className="trademark">TM</sup>
    </button>
    <div className="ivory-reveal" aria-hidden="true"/>
  </main>;
}
function Navigation({ dark = false }) {
  return <nav className={'portfolio-nav' + (dark ? ' dark' : '')} aria-label="Portfolio navigation">
    <Link className="home-mark" to="/" aria-label="Return to homepage" title="Home">MB</Link>
    <NavLink to="/about">About</NavLink><NavLink to="/projects">Projects</NavLink><NavLink to="/pre-ai">Pre-AI</NavLink>
  </nav>;
}
function About() {
  const { state } = useLocation();
  return <main className={'paper about-paper' + (state?.fromSplash ? ' entered' : '')}><Navigation/>
    <span className="script-page-number">01.</span>
    <article className="screenplay">
      <p>My name is Matthew Bachraty.<br/>I'm a mechanical engineer with an interest in design.</p>
      <p>Currently building:<br/>Other Sunday</p>
      <p>Interests:<br/>Skiing, cool tech, AI.</p>
    </article>
    <span className="script-year">2026</span>
  </main>;
}
function Archives() {
  return <main className="paper archive-paper"><Navigation/>
    <section className="archive-gallery" aria-label="Previous website designs">
      {archives.map(a => <article className="archive-card" key={a.name}>
        {a.url.startsWith('/') ? <Link to={a.url}><img src={a.image} alt={a.name + ' preview'}/><span>{a.date}</span></Link>
          : <a href={a.url} target="_blank" rel="noreferrer"><img src={a.image} alt={a.name + ' preview'}/><span>{a.date}</span></a>}
      </article>)}
    </section>
  </main>;
}
function Projects() {
  const [selected, setSelected] = useState(0);
  const change = useCallback(delta => setSelected(i => (i + delta + projects.length) % projects.length), []);
  useEffect(() => {
    const handler = e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); change(e.key === 'ArrowRight' ? 1 : -1); }
    };
    window.addEventListener('keydown',handler);
    return () => window.removeEventListener('keydown',handler);
  }, [change]);
  const active = projects[selected];
  return <main className="garage" style={{'--garage-image': 'url(' + garage + ')'}}>
    <Navigation dark/>
    <header className="garage-header"><h1>Select project</h1><span className="counter">{String(selected+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></header>
    <section className="showroom" aria-label="Project carousel">
      {projects.map((p,i) => {
        const delta = (i-selected+projects.length)%projects.length;
        const position = delta === 0 ? 'active' : delta === 1 ? 'next' : 'previous';
        return <button key={p.name} type="button" aria-label={position==='active' ? 'Selected project: '+p.name : 'Select '+p.name} onClick={() => setSelected(i)} className={'project-card '+position} aria-current={position==='active' ? 'true' : undefined}>
          <div className="browser-window"><div className="browser-bar"><i/><i/><i/></div><img src={p.image} alt={p.name+' website preview'}/></div>
        </button>;
      })}
      <button className="carousel-arrow arrow-prev" aria-label="Previous project" onClick={() => change(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <button className="carousel-arrow arrow-next" aria-label="Next project" onClick={() => change(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
    </section>
    <section className="project-details" aria-live="polite" key={active.name}>
      <div className="project-description"><h2>{active.name}</h2><p>{active.description}</p><div className="project-links"><a href={active.url} target="_blank" rel="noreferrer">View project ↗</a>{active.overview !== active.url && <a href={active.overview} target="_blank" rel="noreferrer">Overview ↗</a>}</div></div>
      <dl className="project-stats"><div><dt>Type</dt><dd>{active.type}</dd></div><div><dt>Year</dt><dd>{active.year}</dd></div><div><dt>Stack</dt><dd>{active.stack}</dd></div></dl>
    </section>
  </main>;
}
export default function Redesign() {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0,0); }, [location.pathname]);
  if (location.pathname === '/about') return <About/>;
  if (location.pathname === '/projects') return <Projects/>;
  if (location.pathname === '/pre-ai' || location.pathname.toLowerCase() === '/webhistory') return <Archives/>;
  if (location.pathname === '/menu') return <Navigate to='/about' replace/>;
  return <Splash/>;
}
