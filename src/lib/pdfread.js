// Reads a PDF statement on the phone with pdf.js, loaded only when a PDF is picked. Nothing is sent
// anywhere. A PDF with a password says so (code 'needs-password' or 'wrong-password').
let lib = null;

async function pdfjs() {
  if (!lib) {
    const [m, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
    m.GlobalWorkerOptions.workerSrc = worker.default;
    lib = m;
  }
  return lib;
}

// → pages: [[{ str, x, y, w, h }]]
export async function readPdfPages(bytes, password) {
  const pdf = await pdfjs();
  const task = pdf.getDocument({ data: bytes.slice(), password: password || undefined, isEvalSupported: false, disableFontFace: true, stopAtErrors: false });
  let doc;
  try {
    doc = await task.promise;
  } catch (e) {
    task.destroy().catch(() => {});
    if (e && e.name === 'PasswordException') {
      const err = new Error(e.code === 2 ? 'wrong-password' : 'needs-password');
      err.code = e.code === 2 ? 'wrong-password' : 'needs-password';
      throw err;
    }
    const err = new Error('This PDF could not be opened.');
    err.code = 'bad-pdf';
    throw err;
  }
  const pages = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      pages.push(
        tc.items
          .filter((it) => typeof it.str === 'string')
          .map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) || 8 }))
      );
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
  return pages;
}
