import { readerUrl } from './reader-location.mjs';

const { runtime, storage, tabs, webNavigation } = globalThis.browser ?? globalThis.chrome;
const reader = new URL(readerUrl);
const pdfHandlerPage = runtime.getURL('pdf.html');
const transfers = new Map();
const historyNavigations = new Set();
const lastSourceKey = tabId => `reading:${tabId}`;

function isReaderPage(url) {
  const page = new URL(url);
  return page.origin === reader.origin && page.pathname === reader.pathname;
}

async function shouldSkipSource(tabId, source) {
  if (!historyNavigations.has(tabId)) return false;
  const key = lastSourceKey(tabId);
  const previous = await storage.session.get(key);
  if (previous[key] !== source || !historyNavigations.has(tabId)) return false;
  await storage.session.remove(key);
  return true;
}

function stagePdf(tabId, { file, page, source }) {
  const ticket = crypto.randomUUID();
  const transfer = { ticket, file, page, source };
  transfers.set(tabId, transfer);
  setTimeout(() => {
    if (transfers.get(tabId) === transfer) transfers.delete(tabId);
  }, 30000);

  const destination = new URL(reader);
  destination.hash = new URLSearchParams({ extension: runtime.id, pdf: ticket }).toString();
  return { url: destination.href };
}

runtime.onMessage.addListener((message, sender, respond) => {
  const tabId = sender.tab?.id;
  if (sender.url !== pdfHandlerPage || !Number.isInteger(tabId)) return;
  if (message?.type === 'skip-original-history-entry') {
    void shouldSkipSource(tabId, message.source).then(respond, () => respond(false));
    return true;
  }
  if (message?.type === 'stage-pdf' && message.file instanceof File && message.file.type === 'application/pdf') {
    respond(stagePdf(tabId, message));
  }
});

runtime.onMessageExternal.addListener((message, sender, respond) => {
  if (message?.type !== 'receive-pdf' || sender.frameId !== 0 || !sender.url || !isReaderPage(sender.url)) return;
  const tabId = sender.tab?.id;
  const transfer = transfers.get(tabId);
  if (!transfer || message.ticket !== transfer.ticket) return;
  transfers.delete(tabId);
  void storage.session.set({ [lastSourceKey(tabId)]: transfer.source }).catch(() => {}).then(() => {
    respond({ file: transfer.file, page: transfer.page });
  });
  return true;
});

webNavigation.onCommitted.addListener(({ frameId, tabId, transitionQualifiers, url }) => {
  if (frameId !== 0) return;
  if (transitionQualifiers.includes('forward_back')) {
    historyNavigations.add(tabId);
    return;
  }
  historyNavigations.delete(tabId);
  if (!isReaderPage(url)) void storage.session.remove(lastSourceKey(tabId)).catch(() => {});
});

tabs.onRemoved.addListener(tabId => {
  transfers.delete(tabId);
  historyNavigations.delete(tabId);
  void storage.session.remove(lastSourceKey(tabId)).catch(() => {});
});
