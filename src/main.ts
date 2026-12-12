import './index.css';
import './App.css';
import { GameEngine } from './engine/gameEngine';
import { DomUI } from './ui/domUI';

// Register Service Worker for PWA
if ('serviceWorker' in navigator && !window.location.host.startsWith('localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const appContainer = document.getElementById('app');
  if (!appContainer) {
    console.error("Root element #app not found");
    return;
  }

  const engine = new GameEngine('bac_challenge');
  new DomUI(appContainer, engine);
});
