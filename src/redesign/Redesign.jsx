import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import otherSunday from '../assets/images/OS-preview.webp';
import smsLoops from '../assets/images/sms-preview.webp';
import hungryGoat from '../assets/images/THGP-preview.webp';
import webOne from '../assets/images/webOne-preview.webp';
import webTwo from '../assets/images/webTwo-preview.webp';
import webThree from '../assets/images/webThree-preview.webp';
import garage from '../assets/images/GarageBackground.webp';
import nameWordmark from '../assets/images/NameWordmark.png';
import portfolioLogo from '../assets/images/PortfolioLogo.svg';
import './Redesign.css';
import PixelTrailBackdrop from './PixelTrailBackdrop';
import ArchiveFolder from './ArchiveFolder';
import showroomBMW from '../assets/images/BMWShowroom.webp';
import clickSound from '../assets/sounds/click.mp3';

const ArcadeRace = React.lazy(() => import('./ArcadeRace'));

let clickAudio;
function playProjectClick() {
  const audio = (clickAudio ||= new Audio(clickSound));
  audio.volume = 0.22;
  audio.currentTime = 0;
  // A blocked browser audio policy should never interrupt navigation.
  audio.play().catch(() => {});
}
function stopProjectClick() {
  if (clickAudio) { clickAudio.pause(); clickAudio.currentTime = 0; }
}

const projects = [
  { name: 'Other Sunday', type: 'Email list / Web app', year: '2023', description: 'An email list for a creative clothing and events brand.', stack: 'Next.js · TypeScript · Tailwind · PostgreSQL', image: otherSunday, url: 'https://osweb-sigma.vercel.app/', overview: 'https://osweb-sigma.vercel.app/' },
  { name: 'The Hungry Goat Pizza', type: 'Online store', year: '2023', description: 'An online reservation experience for a local pizza business.', stack: 'Next.js · TypeScript · Tailwind · PostgreSQL · Firebase', image: hungryGoat, url: 'https://www.thehungrygoatpizza.com/', overview: 'https://dribbble.com/shots/22361602-THE-GOAT-PIZZA' },
  { name: 'SMS Loops', type: 'Web app', year: '2023', description: 'An application that helps companies create referral campaigns using text messages.', stack: 'React · TypeScript · Tailwind · Node.js · Gatsby · PostgreSQL', image: smsLoops, url: 'https://smsloops.com/', overview: 'https://fern-plough-8c1.notion.site/SMS-LOOPS-OVERVIEW-6cb7f40519e84beaad1165bc7eea1635' },
  { name: 'BMW M5', car: true, description: 'A little detour from the usual projects. Take the M5 out for a spin.', image: showroomBMW, stats: [['Race speed', '200 km/h'], ['Drive', 'AWD'], ['Class', 'Arcade GT']] },
];

const archives = [
  { name: 'Website 1.0', date: 'February 2022', image: webOne, url: 'https://mbachrat.github.io/react-deploy/' },
  { name: 'Website 2.0', date: 'August 2022', image: webTwo, url: 'https://mbachrat.github.io/websitetwo/' },
  { name: 'Website 3.0', date: 'October 2022', image: webThree, url: '/archive/2022' },
];

function Splash() {
  const navigate = useNavigate();
  const [entering, setEntering] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const enter = () => {
    if (entering) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { navigate('/about', { state: { fromSplash: true } }); return; }
    setEntering(true);
    timer.current = setTimeout(() => navigate('/about', { state: { fromSplash: true } }), 760);
  };
  return <main className={'splash' + (entering ? ' entering' : '')}>
    <PixelTrailBackdrop paused={entering}/>
    <button className="wordmark" onClick={enter} aria-label="Enter Matthew Bachraty's portfolio">
      <img className="wordmark-image" src={nameWordmark} alt="" width="1448" height="295" draggable="false" />
    </button>
    <div className="ivory-reveal" aria-hidden="true"/>
  </main>;
}
function Navigation({ dark = false }) {
  return <nav className={'portfolio-nav' + (dark ? ' dark' : '')} aria-label="Portfolio navigation">
    <Link className="home-mark" to="/" aria-label="Return to homepage" title="Home"><img className="home-mark-image" src={portfolioLogo} alt="" width="49.34" height="79.7" draggable="false" /></Link>
    <NavLink to="/about">About</NavLink><NavLink to="/projects">Projects</NavLink><NavLink to="/pre-ai">Pre-AI</NavLink>
  </nav>;
}
const socialLinks = [
  { label: 'Instagram', url: 'https://www.instagram.com/matthewbachraty/' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/in/mbachraty/' },
  { label: 'Spotify', url: 'https://open.spotify.com/playlist/37i9dQZF1FbHkvaAl4UBJV?si=256c3741cfb14893' },
];

function AboutSocials() {
  return <nav className="about-socials" aria-label="Social profiles">
    {socialLinks.map(({ label, url }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
  </nav>;
}

function About() {
  const { state } = useLocation();
  return <main className={'paper about-paper' + (state?.fromSplash ? ' entered' : '')}><Navigation/>
    <span className="script-page-number">01.</span>
    <article className="screenplay">
      <p>My name is Matthew Bachraty.<br/>I'm a mechanical engineer with an interest in design.</p>
      <p>Employed:<br/>Technical manager @ EllisDon</p>
      <p>Currently building:<br/>Other Sunday</p>
      <p>Interests:<br/>Skiing, cool tech, AI.</p>
    </article>
    <span className="script-year">2026</span>
    <AboutSocials/>
  </main>;
}
function Archives() {
  return <main className="paper archive-paper"><Navigation dark/>
    <ArchiveFolder archives={archives}/>
  </main>;
}
function Projects() {
  const [selected, setSelected] = useState(0);
  const [racing, setRacing] = useState(false);
  const change = useCallback(delta => {
    playProjectClick();
    setSelected(i => (i + delta + projects.length) % projects.length);
  }, []);
  const selectProject = i => {
    if (i !== selected) {
      playProjectClick();
      setSelected(i);
    }
  };
  useEffect(() => () => stopProjectClick(), []);
  useEffect(() => {
    if (racing) return;
    const handler = e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); change(e.key === 'ArrowRight' ? 1 : -1); }
    };
    window.addEventListener('keydown',handler);
    return () => window.removeEventListener('keydown',handler);
  }, [change, racing]);
  const active = projects[selected];
  if (racing) return <React.Suspense fallback={<div className="race-loading">Loading race…</div>}><ArcadeRace onExit={() => {setRacing(false);window.scrollTo(0,0);}}/></React.Suspense>;
  return <main className="garage" style={{'--garage-image': 'url(' + garage + ')'}}>
    <Navigation dark/>
    <header className="garage-header"><h1>Select project</h1><span className="counter">{String(selected+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></header>
    <section className="showroom" aria-label="Project carousel">
      {projects.map((p,i) => {
        const delta = (i-selected+projects.length)%projects.length;
        const position = delta === 0 ? 'active' : delta === 1 ? 'next' : delta === projects.length - 1 ? 'previous' : 'hidden';
        return <button key={p.name} type="button" aria-label={position==='active' ? 'Selected project: '+p.name : 'Select '+p.name} onClick={() => selectProject(i)} className={'project-card '+position+(p.car?' car-card':'')} tabIndex={position==='hidden'?-1:0} aria-hidden={position==='hidden'?true:undefined} aria-current={position==='active' ? 'true' : undefined}>
          {p.car ? <img className="showroom-car" src={p.image} alt="Midnight navy low-poly BMW M5"/> : <div className="browser-window"><div className="browser-bar"><i/><i/><i/></div><img src={p.image} alt={p.name+' website preview'}/></div>}
        </button>;
      })}
      <button className="carousel-arrow arrow-prev" aria-label="Previous project" onClick={() => change(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <button className="carousel-arrow arrow-next" aria-label="Next project" onClick={() => change(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
    </section>
    <section className="project-details" aria-live="polite" key={active.name}>
      <div className="project-description"><h2>{active.name}</h2><p>{active.description}</p><div className="project-links">{active.car ? <button className="race-launch" onClick={() => {stopProjectClick();setRacing(true);}}><svg className="race-flag-icon" viewBox="0 0 40 28" aria-hidden="true" focusable="false">
        <g transform="translate(20 26) rotate(-28)"><path d="M0 0V-22" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="M0-22H-12V-13H0Z" fill="#fff5d8" stroke="currentColor" strokeWidth=".65"/><path d="M-12-22h3v3h-3zm6 0h3v3h-3zm-3 3h3v3h-3zm6 0h3v3h-3zm-9 3h3v3h-3zm6 0h3v3h-3z" fill="currentColor"/></g>
        <g transform="translate(20 26) rotate(28)"><path d="M0 0V-22" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="M0-22H12V-13H0Z" fill="#fff5d8" stroke="currentColor" strokeWidth=".65"/><path d="M0-22h3v3H0zm6 0h3v3H6zm-3 3h3v3H3zm6 0h3v3H9zm-9 3h3v3H0zm6 0h3v3H6z" fill="currentColor"/></g>
      </svg><span>Race</span><span className="race-launch-arrow" aria-hidden="true">↗</span></button> : <><a href={active.url} target="_blank" rel="noreferrer">View project ↗</a>{active.overview !== active.url && <a href={active.overview} target="_blank" rel="noreferrer">Overview ↗</a>}</>}</div></div>
      <dl className="project-stats">{(active.stats || [['Type',active.type],['Year',active.year],['Stack',active.stack]]).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
  </main>;
}
// Safari draws the status-bar and toolbar areas from the document background.
// Keep older browsers' theme-color metadata synchronized as well.
function usePageChrome(pathname) {
  const path = pathname.toLowerCase();
  const paper = path === '/about' || path === '/menu';
  const archive = path === '/pre-ai' || path === '/webhistory';
  const color = paper ? '#eae8df' : path === '/projects' ? '#0c1011' : archive ? '#317bba' : '#1d1d1d';
  const scheme = paper ? 'light' : 'dark';

  useLayoutEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const theme = document.querySelector('meta[name="theme-color"]');
    const old = {
      htmlBackground: html.style.backgroundColor,
      bodyBackground: body.style.backgroundColor,
      colorScheme: html.style.colorScheme,
      themeColor: theme?.getAttribute('content'),
    };
    html.style.backgroundColor = color;
    body.style.backgroundColor = color;
    html.style.colorScheme = scheme;
    theme?.setAttribute('content', color);

    // Leave the archived, original site untouched when leaving the redesign.
    return () => {
      html.style.backgroundColor = old.htmlBackground;
      body.style.backgroundColor = old.bodyBackground;
      html.style.colorScheme = old.colorScheme;
      if (old.themeColor != null) theme?.setAttribute('content', old.themeColor);
    };
  }, [color, scheme]);
}

export default function Redesign() {
  const location = useLocation();
  usePageChrome(location.pathname);
  useEffect(() => { window.scrollTo(0,0); }, [location.pathname]);
  if (location.pathname === '/about') return <About/>;
  if (location.pathname === '/projects') return <Projects/>;
  if (location.pathname === '/pre-ai' || location.pathname.toLowerCase() === '/webhistory') return <Archives/>;
  if (location.pathname === '/menu') return <Navigate to='/about' replace/>;
  return <Splash/>;
}
