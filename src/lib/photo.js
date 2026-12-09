// Shrinks a bill photo on the phone so it fits in the database on Firebase's free plan.
const MAX_CHARS = 600000; // about 450 KB of picture

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('photo-unreadable'));
    };
    img.src = url;
  });
}

export async function compressPhoto(file) {
  const { img, url } = await loadImage(file);
  try {
    let side = 1400;
    let quality = 0.72;
    for (let i = 0; i < 8; i++) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length <= MAX_CHARS) return data;
      if (quality > 0.5) quality -= 0.1;
      else side = Math.round(side * 0.8);
    }
    throw new Error('photo-too-big');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// A beam card photo for Google Drive: about 1600 px on the long side as a JPEG, usually 150–350 KB
// (a phone camera's photo is 3–5 MB), with printed and handwritten figures still easy to read.
const CARD_MAX_BYTES = 380 * 1024;

function canvasBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('photo-unreadable'))), 'image/jpeg', quality);
  });
}

export async function shrinkPhoto(file) {
  const { img, url } = await loadImage(file);
  try {
    let side = 1600;
    let quality = 0.72;
    let best = null;
    for (let i = 0; i < 8; i++) {
      const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      best = await canvasBlob(canvas, quality);
      if (best.size <= CARD_MAX_BYTES) return best;
      if (quality > 0.55) quality -= 0.08;
      else side = Math.round(side * 0.85);
    }
    return best;
  } finally {
    URL.revokeObjectURL(url);
  }
}
