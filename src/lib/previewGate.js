// Open as a worker: the office (or a worker it allows) sees another worker's job card. While it is
// a preview, nothing that card does is sent: every write from the job card asks this gate first.
let gate = null; // null (his own card) | { send: false | true, name }

export function setPreview(g) {
  gate = g;
}
// Some other worker's card is open (preview or sending for him).
export function previewOn() {
  return !!gate;
}
// A write from the job card: refused while it is only a preview.
export function guardSend() {
  if (!gate || gate.send) return null;
  if (typeof window !== 'undefined' && window.dispatchEvent) {
    try {
      window.dispatchEvent(new CustomEvent('jc-preview-blocked'));
    } catch (e) {
      /* no events here */
    }
  }
  const e = new Error('Preview only: nothing is sent.');
  e.code = 'preview';
  return e;
}
