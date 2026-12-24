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
import garageSound from '../assets/sounds/garage.mp3';
import clickSound from '../assets/sounds/click.mp3';

let garageAudio, clickAudio;
function playProjectSound(type) {
  const isGarage = type === 'garage';
  const audio = isGarage
    ? (garageAudio ||= new Audio(garageSound))
    : (clickAudio ||= new Audio(clickSound));
  audio.volume = isGarage ? 0.25 : 0.22;
  audio.currentTime = 0;
  // A blocked browser audio policy should never interrupt navigation.
  audio.play().catch(() => {});
}
function stopProjectSounds() {
  for (const audio of [garageAudio, clickAudio]) {
    if (audio) { audio.pause(); audio.currentTime = 0; }
  }
}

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
  const { pathname } = useLocation();
  const enterProjects = e => {
    if (pathname !== '/projects' && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      playProjectSound('garage');
    }
  };
  return <nav className={'portfolio-nav' + (dark ? ' dark' : '')} aria-label="Portfolio navigation">
    <Link className="home-mark" to="/" aria-label="Return to homepage" title="Home"><img className="home-mark-image" src={portfolioLogo} alt="" width="49.34" height="79.7" draggable="false" /></Link>
    <NavLink to="/about">About</NavLink><NavLink to="/projects" onClick={enterProjects}>Projects</NavLink><NavLink to="/pre-ai">Pre-AI</NavLink>
  </nav>;
}
const listeningNow = [
  { title: 'Music All Over Her Body', artist: 'Finn Askew', url: 'https://ditto.fm/musicalloverherbody' },
  { title: 'Just Good Friends', artist: 'Michael Jackson', url: 'https://music.apple.com/us/song/559334755' },
  { title: 'Eleanor Rigby', artist: 'The Beatles', url: 'https://music.apple.com/us/song/1441164806' },
];

function ListeningNow() {
  return <section className="listening-now" aria-labelledby="listening-heading">
    <h2 id="listening-heading">Listening to now:</h2>
    <ol className="listening-tracks">
      {listeningNow.map((track, i) => (
        <li key={track.title}>
          <a href={track.url} target="_blank" rel="noopener noreferrer" aria-label={`Listen to ${track.title} by ${track.artist} (opens listening service)`}>
            <span className="track-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}.</span>
            <span className="track-info"><span className="track-title">{track.title}</span><span className="track-artist">{track.artist}</span></span>
            <span className="track-link-arrow" aria-hidden="true">↗</span>
          </a>
        </li>
      ))}
    </ol>
  </section>;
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
    <ListeningNow/>
    <span className="script-year">2026</span>
  </main>;
}
function Archives() {
  return <main className="paper archive-paper"><Navigation dark/>
    <ArchiveFolder archives={archives}/>
  </main>;
}
function Projects() {
  const [selected, setSelected] = useState(0);
  const change = useCallback(delta => {
    playProjectSound('click');
    setSelected(i => (i + delta + projects.length) % projects.length);
  }, []);
  const selectProject = i => {
    if (i !== selected) {
      playProjectSound('click');
      setSelected(i);
    }
  };
  useEffect(() => () => stopProjectSounds(), []);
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
        return <button key={p.name} type="button" aria-label={position==='active' ? 'Selected project: '+p.name : 'Select '+p.name} onClick={() => selectProject(i)} className={'project-card '+position} aria-current={position==='active' ? 'true' : undefined}>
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
