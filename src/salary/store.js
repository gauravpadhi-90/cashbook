import { backend, files } from '../store/index.js';
import { makeSalaryStore } from '../store/salaryActions.js';
import { makeBeamStore } from '../store/beamActions.js';

export const sal = makeSalaryStore(backend);
export const beamStore = makeBeamStore(backend);
export { backend, files };
