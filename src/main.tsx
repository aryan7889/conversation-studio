import '@fontsource-variable/hanken-grotesk';
import '@fontsource-variable/red-hat-display';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/studio.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
