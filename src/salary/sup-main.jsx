import { render } from 'preact';
import '../app/app.css';
import './salary.css';
import '../desk/desk.css';
import { SupDesk } from './SupDesk.jsx';

// The supervisor's reports: the office web app's own report screens, opened inside his job card.
render(<SupDesk />, document.getElementById('app'));
