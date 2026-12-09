import { firebaseConfig } from '../config.js';
import { createLocalBackend } from './backend-local.js';
import { createFirebaseBackend } from './backend-firebase.js';
import { makeStore } from './actions.js';
import { makeFileStore } from './fileActions.js';

// VITE_LOCAL=1 builds a trial copy that keeps data in the browser (used for testing).
const local = !firebaseConfig || import.meta.env.VITE_LOCAL === '1';

export const backend = local ? createLocalBackend() : createFirebaseBackend(firebaseConfig);
export const store = makeStore(backend);
export const files = makeFileStore(backend);
