import { backend } from '../store/index.js';
import { makeSalaryStore } from '../store/salaryActions.js';

export const sal = makeSalaryStore(backend);
export { backend };
