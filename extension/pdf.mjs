import { readerUrl } from './reader-location.mjs';

const { mimeHandler, runtime, tabs } = globalThis.browser ?? globalThis.chrome;

function nameFromUrl(url) {
  try {
    const filename = decodeURIComponent(url.pathname.split('/').at(-1) || 'document.pdf');
    return /\.pdf$/i.test(filename) ? filename : `${filename}.pdf`;
  } catch {
    return 'document.pdf';
  }
}

async function readPdfStream(url) {
  const abort = new AbortController();
  let timeout;
  const resetTimeout = () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => abort.abort(), 30000);
  };

  resetTimeout();
  try {
    const response = await fetch(url, { signal: abort.signal });
    if (!response.ok || !response.body) throw new Error('The PDF stream is unavailable.');
    const stream = response.body.pipeThrough(new TransformStream({
      transform(chunk, output) {
        resetTimeout();
        output.enqueue(chunk);
      },
    }));
    return await new Response(stream).blob();
  } finally {
    clearTimeout(timeout);
  }
}

async function openPdf() {
  try {
    const info = await mimeHandler.getStreamInfo();
    const originalUrl = new URL(info.originalUrl);
    const requestedPage = Number(new URLSearchParams(originalUrl.hash.slice(1)).get('page'));
    const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    originalUrl.hash = '';

    const source = originalUrl.href;
    if (!info.embedded && await runtime.sendMessage({ type: 'skip-original-history-entry', source })) {
      await tabs.goBack(info.tabId);
      return;
    }

    const blob = await readPdfStream(info.streamUrl);

    const reader = await fetch(readerUrl, {
      method: 'HEAD',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!reader.ok) throw new Error('The reader is unavailable.');

    const file = new File([blob], nameFromUrl(originalUrl), { type: 'application/pdf' });
    const { url } = (await runtime.sendMessage({ type: 'stage-pdf', file, page, source, embedded: info.embedded })) ?? {};
    if (!url) throw new Error('The reader did not receive the PDF.');
    if (info.embedded) {
      const frame = document.createElement('iframe');
      frame.title = 'PDFluent';
      frame.src = url;
      document.body.replaceChildren(frame);
    } else {
      await tabs.update(info.tabId, { url });
    }
  } catch (error) {
    console.warn('PDFluent:', error.message);
    try {
      await mimeHandler.abortAndFallbackToNativeHandler();
    } catch {
      document.getElementById('status').textContent = '无法打开 PDF。请重新打开链接或文件。';
    }
  }
}

void openPdf();
