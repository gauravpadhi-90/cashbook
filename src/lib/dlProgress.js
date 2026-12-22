// A bar at the top of the screen while a photo, voice note or file comes from Google Drive, like
// WhatsApp: how much has come and how much is left (the owner's ask, 22 Dec 2026). Plain page
// code, so every app shows it without changes to its screens. Icons and numbers, no words.
const live = new Map(); // id -> { icon, got, total }
let seq = 0;
let box = null;

const mb = (n) => (n / 1048576).toFixed(n < 10485760 ? 1 : 0);

function draw() {
  if (typeof document === 'undefined') return;
  if (!live.size) {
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
  const list = [...live.values()];
  const d = list[list.length - 1];
  const more = list.length > 1 ? ' (+' + (list.length - 1) + ')' : '';
  const fill = box.querySelector('.dlfill');
  if (d.total > 0) {
    const part = Math.min(1, d.got / d.total);
    box.querySelector('.dltext').textContent = '⬇️ ' + d.icon + ' ' + mb(Math.min(d.got, d.total)) + ' / ' + mb(d.total) + ' MB · ' + Math.round(part * 100) + '%' + more;
    fill.style.width = Math.round(part * 100) + '%';
    fill.classList.remove('dlwait');
  } else {
    box.querySelector('.dltext').textContent = '⬇️ ' + d.icon + ' ' + mb(d.got) + ' MB' + more;
    fill.style.width = '';
    fill.classList.add('dlwait');
  }
}

// icon: what is coming (📷, 🎙️, 📄); size: the file's bytes, when known (0: not known).
export function dlStart(icon, size) {
  const id = ++seq;
  live.set(id, { icon: icon || '📷', got: 0, total: Number(size) || 0 });
  draw();
  return {
    // bytes: how much of the file has come (the script sends it as text, 4 letters for 3 bytes).
    update(bytes) {
      const d = live.get(id);
      if (!d) return;
      d.got = bytes;
      draw();
    },
    end() {
      live.delete(id);
      draw();
    },
  };
}

// The file's bytes from the letters of the script's answer that have come.
export const fileBytes = (letters) => Math.round((letters * 3) / 4);
