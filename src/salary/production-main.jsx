import { render } from 'preact';
import '../app/app.css';
import './salary.css';
import { App } from './App.jsx';

// The supervisor's own link: meters, attendance, designs and the meter reading, nothing about money.
render(<App production />, document.getElementById('app'));

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
}
