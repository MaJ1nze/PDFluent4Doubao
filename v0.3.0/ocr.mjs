import { PermissionFlag } from './pdfjs/build/pdf.mjs';

const asset = path => new URL(`./ocr/${path}`, import.meta.url).href;

function snapshot(source) {
  const ratio = Math.min(1, 2200 / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * ratio));
  canvas.height = Math.max(1, Math.round(source.height * ratio));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function paint(layer, lines) {
  if (!lines.length) return;
  const width = layer.clientWidth;
  const height = layer.clientHeight;
  if (!width || !height) return;
  const existing = layer.querySelector('.ocr-layer');
  const size = `${width}×${height}`;
  if (existing?.dataset.size === size) return;
  existing?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'ocr-layer';
  overlay.dataset.size = size;
  const context = document.createElement('canvas').getContext('2d');
  for (const { text, left, top, lineWidth, lineHeight } of lines) {
    const fontSize = Math.max(1, lineHeight * height * 1.2);
    const span = document.createElement('span');
    span.textContent = text;
    context.font = `${fontSize}px sans-serif`;
    const textWidth = context.measureText(text).width;
    span.style.left = `${left * 100}%`;
    span.style.top = `${(top - lineHeight * 0.1) * 100}%`;
    span.style.fontSize = `${fontSize}px`;
    span.style.transform = `scaleX(${lineWidth * width / textWidth})`;
    if (overlay.childNodes.length) overlay.append('\n');
    overlay.append(span);
  }
  layer.prepend(overlay);
}

async function recognize(worker, canvas) {
  const { data } = await worker.recognize(canvas, {}, { blocks: true });
  const lines = (data.blocks ?? []).flatMap(block => block.paragraphs.flatMap(paragraph => paragraph.lines));
  return lines.filter(({ text, bbox }) => text.trim() && bbox.x1 > bbox.x0 && bbox.y1 > bbox.y0)
    .map(({ text, bbox }) => ({
      text: text.trim(), left: bbox.x0 / canvas.width, top: bbox.y0 / canvas.height,
      lineWidth: (bbox.x1 - bbox.x0) / canvas.width, lineHeight: (bbox.y1 - bbox.y0) / canvas.height,
    }));
}

async function createWorker() {
  const { default: tesseract } = await import('./ocr/tesseract.mjs');
  const failure = Promise.withResolvers();
  const worker = tesseract.createWorker('eng', tesseract.OEM.LSTM_ONLY, {
    workerPath: asset('worker.js'), corePath: asset('core/'), langPath: asset('data/'),
    workerBlobURL: false, errorHandler: failure.reject,
  });
  return Promise.race([worker, failure.promise]);
}

export function installOcr(viewer, eventBus, report) {
  const scanned = new WeakSet();
  const results = new WeakMap();
  const failed = new WeakSet();
  const current = () => viewer.getPageView(viewer.currentPageNumber - 1);
  let worker;
  let busy = false;

  function scanCurrent() {
    const view = current();
    if (busy || !view?.canvas?.width || !view.canvas.height || !scanned.has(view) || failed.has(view) || results.has(view)) return;
    busy = true;
    const pdf = viewer.pdfDocument;
    const samePage = () => viewer.pdfDocument === pdf && current() === view;
    void scan(view, pdf, samePage);
  }

  async function scan(view, pdf, samePage) {
    let timeout;
    try {
      const permissions = await pdf.getPermissions();
      if (permissions && !permissions.has(PermissionFlag.COPY)) {
        failed.add(view);
        return;
      }
      if (!samePage()) return;
      report('正在识别扫描页…');
      const canvas = snapshot(view.canvas);
      const active = worker ??= createWorker();
      const timedOut = new Promise((_, reject) => { timeout = setTimeout(reject, 45000); });
      const lines = await Promise.race([active.then(instance => recognize(instance, canvas)), timedOut]);
      results.set(view, lines);
      if (view.textLayer?.div) paint(view.textLayer.div, lines);
      if (samePage()) report('');
    } catch {
      failed.add(view);
      void worker?.then(instance => instance.terminate(), () => {});
      worker = undefined;
      if (samePage()) report('扫描文字识别失败，原页仍可阅读。');
    } finally {
      clearTimeout(timeout);
      busy = false;
      scanCurrent();
    }
  }

  eventBus.on('textlayerrendered', ({ source: view, error }) => {
    const layer = view.textLayer?.div;
    if (error || !layer) return;
    const lines = results.get(view);
    if (lines) paint(layer, lines);
    else if (!layer.textContent.trim()) scanned.add(view);
    scanCurrent();
  });
  eventBus.on('pagechanging', () => {
    report('');
    scanCurrent();
  });
}
