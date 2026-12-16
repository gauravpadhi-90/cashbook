import { backend, files } from '../store/index.js';
import { makeSalaryStore } from '../store/salaryActions.js';
import { makeBeamStore } from '../store/beamActions.js';
import { makeChallanStore } from '../store/challanActions.js';
import { makeDesignStore } from '../store/designActions.js';

export const sal = makeSalaryStore(backend);
export const beamStore = makeBeamStore(backend);
export const challanStore = makeChallanStore(backend);
export const designStore = makeDesignStore(backend);
export { backend, files };
