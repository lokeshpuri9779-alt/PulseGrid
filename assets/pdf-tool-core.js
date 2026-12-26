/* PulseGrid PDF tool safety and accessibility helpers. No files leave the browser. */
(function (root) {
  'use strict';
  const MAX_FILE_BYTES = 40 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 80 * 1024 * 1024;
  const MAX_FILES = 20;
  const MAX_PAGES = 500;
  const PDF_LIB_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
  const PDF_LIB_INTEGRITY = 'sha256-D5pcrQeUHwgmWGyU4InYm5GMRuXBfPLVo8b2ZuO8aU8=';
  let pdfLibPromise = null;
  function ensurePdfLib() {
    if (root.PDFLib && root.PDFLib.PDFDocument) return Promise.resolve(root.PDFLib);
    if (pdfLibPromise) return pdfLibPromise;
    pdfLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PDF_LIB_URL;
      script.integrity = PDF_LIB_INTEGRITY;
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.onload = () => root.PDFLib && root.PDFLib.PDFDocument
        ? resolve(root.PDFLib)
        : reject(new Error('PDF library loaded without the expected API.'));
      script.onerror = () => reject(new Error('PDF library request failed.'));
      document.head.appendChild(script);
    }).catch(error => { pdfLibPromise = null; throw error; });
    return pdfLibPromise;
  }
  function invalid(message) { const e = new Error(message); e.userFacing = true; throw e; }
  function pageIndices(spec, count) {
    if (!Number.isSafeInteger(count) || count < 1) invalid('The PDF has no usable pages.');
    if (typeof spec !== 'string' || !spec.trim() || spec.length > 2000) invalid('Enter page numbers such as 1-3,5.');
    const tokens = spec.split(',');
    if (tokens.length > MAX_PAGES) invalid('Too many page ranges.');
    const seen = new Set(), output = [];
    for (const token of tokens) {
      const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(token);
      if (!match) invalid('Use page numbers or ranges such as 1-3,5.');
      const first = Number(match[1]), last = match[2] === undefined ? first : Number(match[2]);
      if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 1 || last < 1 || first > count || last > count)
        invalid(\`Choose pages between 1 and \${count}.\`);
      const direction = first <= last ? 1 : -1;
      if (Math.abs(last - first) + 1 > MAX_PAGES) invalid(\`Select no more than \${MAX_PAGES} pages.\`);
      for (let p = first; ; p += direction) {
        if (!seen.has(p)) { seen.add(p); output.push(p - 1); }
        if (output.length > MAX_PAGES) invalid(\`Select no more than \${MAX_PAGES} pages.\`);
        if (p === last) break;
      }
    }
    return output;
  }
  async function validateFiles(files, kind = 'pdf', min = 1) {
    const chosen = Array.from(files || []);
    if (chosen.length < min) invalid(kind === 'image' ? 'Choose one or more PNG/JPEG images.' : min > 1 ? 'Choose at least two PDFs.' : 'Choose a PDF.');
    if (chosen.length > MAX_FILES) invalid(\`Choose no more than \${MAX_FILES} files at a time.\`);
    if (chosen.some(f => !Number.isFinite(f.size) || f.size < 1 || f.size > MAX_FILE_BYTES))
      invalid('Each file must be non-empty and at most 40 MB.');
    if (chosen.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) invalid('Combined file size must be at most 80 MB.');
    const output = [];
    for (const file of chosen) {
      const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
      const pdf = head.length >= 5 && head.slice(0, Math.min(1024, head.length)).some((_, i) =>
        i <= head.length - 5 && head[i] === 37 && head[i+1] === 80 && head[i+2] === 68 && head[i+3] === 70 && head[i+4] === 45);
      const png = head.length >= 8 && [137,80,78,71,13,10,26,10].every((v,i) => head[i] === v);
      const jpeg = head.length >= 3 && head[0] === 255 && head[1] === 216 && head[2] === 255;
      if (kind === 'pdf' && !pdf) invalid('One selected file is not a valid PDF.');
      if (kind === 'image' && !png && !jpeg) invalid('Only PNG and JPEG images are supported.');
      output.push({ file, type: kind === 'pdf' ? 'pdf' : png ? 'png' : 'jpeg' });
    }
    return output;
  }
  function download(bytes, filename) {
    if (!bytes || !bytes.length) invalid('The output document is empty.');
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = filename; link.style.display = 'none';
    document.body.appendChild(link);
    try { link.click(); } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
  }
  async function run(button, result, task) {
    if (button.disabled) return;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    result.setAttribute?.('role', 'status');
    result.setAttribute?.('aria-live', 'polite');
    result.setAttribute?.('aria-atomic', 'true');
    result.textContent = 'Processing locally in your browser…';
    try {
      try { await ensurePdfLib(); }
      catch { invalid('PDF tools could not load. Check your connection and try again.'); }
      const message = await task();
      result.textContent = message;
      if (typeof root.pgTrack === 'function') root.pgTrack('tool_use');
    } catch (e) {
      result.textContent = e && e.userFacing ? e.message : 'Could not process this file. It may be encrypted, damaged, or too complex for your device.';
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
  const api = Object.freeze({ MAX_FILE_BYTES, MAX_TOTAL_BYTES, MAX_FILES, MAX_PAGES, pageIndices, validateFiles, download, run, invalid });
  root.PulseGridPDF = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
