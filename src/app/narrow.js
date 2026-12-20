// A phone-width screen (not the web app): screens show a narrower table there and open the rest
// with a tap. Follows the screen when it turns.
import { useEffect, useState } from 'preact/hooks';
import { inDesk } from './desk.js';

const QUERY = '(max-width: 640px)';
const mq = () => (typeof matchMedia === 'function' ? matchMedia(QUERY) : null);

export function useNarrow() {
  const [narrow, setNarrow] = useState(() => !inDesk && !!(mq() && mq().matches));
  useEffect(() => {
    const m = mq();
    if (inDesk || !m) return undefined;
    const on = () => setNarrow(m.matches);
    if (m.addEventListener) m.addEventListener('change', on);
    else m.addListener(on);
    return () => (m.removeEventListener ? m.removeEventListener('change', on) : m.removeListener(on));
  }, []);
  return narrow;
}
