import { render } from 'preact';
import '../app/app.css';
import '../salary/salary.css';
import './pnl.css';
import { App } from './App.jsx';

render(<App />, document.getElementById('app'));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
}
