import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import '@fontsource-variable/dm-sans';
import '@fontsource/newsreader/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { DesktopOnly } from './ui/DesktopOnly';
import { useStore } from './state/store';
import './ui/tokens.css';
import './ui/shared.css';
import './ui/app.css';

useStore.getState().init();
// A template link should show the dashboard, even if a project was open last time.
if (new URLSearchParams(window.location.search).has('template')) useStore.getState().close();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DesktopOnly>
      <App />
    </DesktopOnly>
  </StrictMode>,
);
