// Every save in the store tests is also built as a real Firestore write batch (never sent), so data
// Firebase would refuse (a list inside a list, a bad value) fails the tests the way it fails in the app.
import { initializeApp } from 'firebase/app';
import { initializeFirestore, writeBatch, doc, terminate } from 'firebase/firestore';
import { withNow } from '../src/store/backend-firebase.js';

const app = initializeApp({ apiKey: 'test', projectId: 'demo-check', appId: '1:1:web:1' }, 'firestore-check');
const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

export function checkWrites(writes) {
  const batch = writeBatch(db);
  for (const w of writes) {
    const ref = doc(db, ...w.path);
    if (w.mode === 'delete') batch.delete(ref);
    else if (w.mode === 'update') batch.update(ref, withNow(w.data));
    else if (w.mode === 'merge') batch.set(ref, withNow(w.data), { merge: true });
    else batch.set(ref, withNow(w.data));
  }
}

export function checked(backend) {
  return {
    ...backend,
    commit(writes) {
      checkWrites(writes);
      return backend.commit(writes);
    },
  };
}

export const closeCheck = () => terminate(db);
