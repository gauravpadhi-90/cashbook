import { render } from 'preact';
import '../app/app.css';
import '../salary/salary.css';
import './desk.css';
import { App } from './App.jsx';

// Tashi Creation on a big screen: one menu for every part, a Home page, and wide reports.
render(<App />, document.getElementById('app'));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
}
