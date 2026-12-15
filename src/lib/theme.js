// Dark (A · Sunset Purple) / Light (B · Sunny Meadow) mode
import { useEffect, useState } from 'react';

const KEY = 'agl-theme';
const listeners = new Set();

export const getTheme = () => (localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'); // first visit = dark
export function applyTheme(t = getTheme()) {
  document.documentElement.dataset.theme = t;
}
export function setTheme(t) {
  localStorage.setItem(KEY, t);
  applyTheme(t);
  listeners.forEach((fn) => fn(t));
}
export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function useTheme() {
  const [t, setT] = useState(getTheme());
  useEffect(() => onThemeChange(setT), []);
  return t;
}

// Colours that are drawn from JavaScript (sprites, SVG hills) instead of CSS
export const TOKENS = {
  dark: {
    ink: '#2A1B4D',
    dino: 'green', dino2: 'pink', dino3: 'blue', dino4: 'yellow',
    far: '#6A4FB0', near: '#3F9E6E',
    sun: { Y: '#FFE27A', O: '#FFB35E', P: '#FF8FB1' },
    cloud: { W: '#FFFFFF', S: '#E9DCF5' },
    egg: { D: '#2A1B4D', Y: '#FFD45E', W: '#FFFFFF', O: '#FFB347' },
    stars: true,
  },
  light: {
    ink: '#1E3A5F',
    dino: 'orange', dino2: 'blue', dino3: 'pink', dino4: 'yellow',
    far: '#8FD9A8', near: '#4FB86A',
    sun: { Y: '#FFF3A6', O: '#FFD84D', P: '#FFB238' },
    cloud: { W: '#FFFFFF', S: '#D6ECFA' },
    egg: { D: '#1E3A5F', Y: '#FFC93C', W: '#FFFFFF', O: '#FF9F43' },
    stars: false,
  },
};
export const useTokens = () => TOKENS[useTheme()];
