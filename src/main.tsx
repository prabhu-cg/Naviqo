import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import '@fontsource-variable/dm-sans';
import '@fontsource/newsreader/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { useStore } from './state/store';
import './ui/tokens.css';
import './ui/app.css';

useStore.getState().init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
