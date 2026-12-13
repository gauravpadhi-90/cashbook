import { render } from 'preact';
import '../app/app.css';
import './salary.css';
import { CardApp } from './CardApp.jsx';
import { inDesk } from '../app/desk.js';

// Inside the big-screen web app the job card keeps its own title (the worker's name, or Job cards).
if (inDesk) document.documentElement.classList.add('keeptitle');

render(<CardApp />, document.getElementById('app'));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
}
