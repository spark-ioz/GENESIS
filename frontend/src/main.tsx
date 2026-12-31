import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { StoreProvider } from './store';
import { CloudProvider } from './cloud';
import './theme.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><CloudProvider><StoreProvider><App /></StoreProvider></CloudProvider></React.StrictMode>);

if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
