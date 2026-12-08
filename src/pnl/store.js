import { backend } from '../store/index.js';
import { makePnlStore } from '../store/pnlActions.js';
import { makeSalaryStore } from '../store/salaryActions.js';
import { makeBankStore } from '../store/bankActions.js';

export const pnl = makePnlStore(backend);
export const sal = makeSalaryStore(backend);
export const bankStore = makeBankStore(backend);
export { backend };
