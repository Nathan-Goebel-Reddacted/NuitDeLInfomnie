import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
import { App } from './App';
import { CoffeeSplash } from './components/CoffeeSplash';
import { installErrorReporting } from './lib/logger';

installErrorReporting();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CoffeeSplash />
    <App />
  </StrictMode>,
);
