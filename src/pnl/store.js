import { backend } from '../store/index.js';
import { makePnlStore } from '../store/pnlActions.js';
import { makeSalaryStore } from '../store/salaryActions.js';

export const pnl = makePnlStore(backend);
export const sal = makeSalaryStore(backend);
export { backend };
