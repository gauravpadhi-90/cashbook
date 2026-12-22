// A bar at the top of the screen while a photo, voice note or file comes from Google Drive, or
// goes up to it, like WhatsApp: how much has come or gone and how much is left (the owner's asks,
// 22 Dec 2026). Plain page code, so every app shows it without changes to its screens. Icons and
// numbers; an upload ends with Sent or Not sent in the phone's language.
import { words, storedLang } from './i18n.js';

const live = new Map(); // id -> { icon, got, total, up }
let note = null; // { text, bad } shown for a moment after an upload
let seq = 0;
let box = null;

const mb = (n) => (n / 1048576).toFixed(n < 10485760 ? 1 : 0);

function draw() {
  if (typeof document === 'undefined') return;
  if (!live.size && !note) {
    if (box) box.style.display = 'none';
    return;
  }
  if (!box) {
    box = document.createElement('div');
    box.className = 'dlbar';
    box.setAttribute('role', 'status');
    box.innerHTML = '<span class="dltext"></span><span class="dltrack"><i class="dlfill"></i></span>';
    document.body.appendChild(box);
  }
  box.style.display = '';
  box.classList.toggle('dlbad', !!(note && note.bad && !live.size));
  if (!live.size) {
    box.querySelector('.dltext').textContent = note.text;
    const f = box.querySelector('.dlfill');
    f.classList.remove('dlwait');
    f.style.width = note.bad ? '0%' : '100%';
    return;
  }
  const list = [...live.values()];
  const d = list[list.length - 1];
  const more = list.length > 1 ? ' (+' + (list.length - 1) + ')' : '';
  const fill = box.querySelector('.dlfill');
  if (d.up) {
    // Going up: its size, and the bar moves until the script says it has it.
    box.querySelector('.dltext').textContent = '⬆️ ' + d.icon + ' ' + mb(d.total) + ' MB' + more;
    fill.style.width = '';
    fill.classList.add('dlwait');
  } else if (d.total > 0) {
    const part = Math.min(1, d.got / d.total);
    box.querySelector('.dltext').textContent = (d.up ? '⬆️ ' : '⬇️ ') + d.icon + ' ' + mb(Math.min(d.got, d.total)) + ' / ' + mb(d.total) + ' MB · ' + Math.round(part * 100) + '%' + more;
    fill.style.width = Math.round(part * 100) + '%';
    fill.classList.remove('dlwait');
  } else {
    box.querySelector('.dltext').textContent = (d.up ? '⬆️ ' : '⬇️ ') + d.icon + ' ' + mb(d.got) + ' MB' + more;
    fill.style.width = '';
    fill.classList.add('dlwait');
  }
}

// icon: what is coming (📷, 🎙️, 📄); size: the file's bytes, when known (0: not known); up: going
// up (an upload).
export function dlStart(icon, size, up) {
  const id = ++seq;
  live.set(id, { icon: icon || '📷', got: 0, total: Number(size) || 0, up: !!up });
  draw();
  return {
    // bytes: how much of the file has come (the script sends it as text, 4 letters for 3 bytes).
    update(bytes) {
      const d = live.get(id);
      if (!d) return;
      d.got = bytes;
      draw();
    },
    // ok: for an upload, whether it went (✅ Sent) or not (❌ Not sent. Try again.), shown a moment.
    end(ok) {
      const d = live.get(id);
      live.delete(id);
      if (d && d.up && ok !== undefined) {
        const t = words(storedLang());
        note = ok ? { text: '✅ ' + d.icon + ' ' + t('upSent') } : { text: '❌ ' + d.icon + ' ' + t('upFailed'), bad: true };
        const mine = note;
        setTimeout(() => {
          if (note === mine) {
            note = null;
            draw();
          }
        }, ok ? 1800 : 5000);
      }
      draw();
    },
  };
}

// The file's bytes from the letters of the script's answer that have come.
export const fileBytes = (letters) => Math.round((letters * 3) / 4);
