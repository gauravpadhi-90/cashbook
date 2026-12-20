import { useEffect, useMemo, useState } from 'preact/hooks';
import { backend } from '../store/index.js';
import { accessFrom, makeAccess, personName, SUPERVISOR } from '../lib/access.js';

// What the signed-in login may see and do, in every app (see src/lib/access.js).
// Trial mode (data kept in this browser): ?as=<email> tries the app as that login, with the ticks
// saved for it in the trial's Logins page; ?role=supervisor as a supervisor from before the ticks;
// otherwise as the master.
function trialAccess(own, params) {
  const as = params.get('as');
  if (as) {
    if (!own.ready) return makeAccess({ ready: false });
    return makeAccess({ areas: own.data && !own.data.removed ? own.data.areas : {}, newRules: true, email: as.toLowerCase() });
  }
  if (params.get('role') === 'supervisor') return makeAccess({ areas: SUPERVISOR, legacy: true, email: 'supervisor@trial' });
  return makeAccess({ master: true, newRules: true, email: 'trial' });
}

export function useAccess(user) {
  const local = backend.mode === 'local';
  const params = local ? new URLSearchParams(location.search) : null;
  const email = String((local ? params.get('as') : user && user.email) || '').toLowerCase();
  const [own, setOwn] = useState({ ready: false });
  const [book, setBook] = useState({ ready: false });
  const [config, setConfig] = useState({ ready: false });
  // Firebase opens the personal and trading passbook only to the master: that tells who the master is.
  const [personal, setPersonal] = useState({ ready: local });
  useEffect(() => (local || !user ? undefined : backend.watchDoc(['bank', 'personal'], setPersonal, { server: true })), [email]);
  useEffect(() => {
    setOwn({ ready: false });
    if (!email) {
      setOwn({ ready: true, data: null });
      return undefined;
    }
    return backend.watchDoc(['access', email], setOwn);
  }, [email]);
  useEffect(() => backend.watchDoc(['books', 'jacquard'], setBook), []);
  useEffect(() => backend.watchDoc(['salary', 'jacquard'], setConfig), []);

  return useMemo(() => {
    const logins = (book.data && book.data.logins) || null;
    const supervisors = (config.data && config.data.supervisors) || [];
    let a;
    if (local) a = trialAccess(own, params);
    else if (!own.ready || !book.ready || !config.ready || !personal.ready) a = makeAccess({ ready: false });
    else a = accessFrom({ email, own, book, config, personal });
    // person: the name this login writes on what it saves ('' = the shared login: the phone says who
    // is using it). Trial mode as the master keeps asking; ?as=<email> works as the live apps do.
    const person = local && !params.get('as') ? '' : personName({ access: a, email, own, logins });
    return { ...a, logins, supervisors, person };
  }, [local, email, own, book, config, personal]);
}
