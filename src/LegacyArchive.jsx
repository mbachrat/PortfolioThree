import React from 'react';
import { useLocation } from 'react-router-dom';
import Nav from './components/nav/Nav';
import Hero from './components/hero/Hero';
import Portfolio from './components/portfolio/Portfolio';
import About from './components/about/About';
import Footer from './components/footer/Footer';
import InputWeb from './secondpage/InputWeb';
import GlobalStyles from './styles/GlobalStyles';
import { ThemeProvider } from 'styled-components';
import { darkTheme } from './styles/theme';

export default function LegacyArchive() {
  const { pathname } = useLocation();
  return <ThemeProvider theme={darkTheme}>
    <GlobalStyles/>
    {pathname === '/archive/history'
      ? <div><InputWeb/></div>
      : <div className="App"><Nav/><Hero/><Portfolio/><About/><Footer/></div>}
  </ThemeProvider>;
}
