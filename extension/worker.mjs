import { showDoubaoSelection } from './selection.mjs';

const { action, permissions, runtime, scripting, tabs, webNavigation, windows } = globalThis.chrome;
const host = 'io.github.maj1nze.pdfluent';
let revision = 0;
let active;

function stopWatching() {
  const previous = active;
  active = undefined;
  previous?.port.disconnect();
}

async function refresh() {
  const check = ++revision;
  const [tab] = await tabs.query({ active: true, lastFocusedWindow: true });
  if (check !== revision) return;
  if (!Number.isInteger(tab?.id) || !/^(https?:|file:)/.test(tab.url ?? '')) {
    stopWatching();
    return;
  }

  const [frame] = await scripting.executeScript({
    target: { tabId: tab.id },
    func: () => document.contentType === 'application/pdf' ? location.href.split('#')[0] : null,
  }).catch(() => []);
  if (check !== revision) return;
  if (!frame?.result) {
    stopWatching();
    return;
  }
  if (active?.tabId === tab.id && active.documentId === frame.documentId) return;
  stopWatching();

  const port = runtime.connectNative(host);
  const target = { tabId: tab.id, windowId: tab.windowId, documentId: frame.documentId, url: frame.result, port };
  active = target;
  port.onDisconnect.addListener(() => {
    void runtime.lastError;
    if (active === target) active = undefined;
  });
  port.onMessage.addListener(message => {
    if (active === target && message?.type === 'selection' && typeof message.text === 'string') {
      void showSelection(target, message).catch(() => {});
    }
  });
  port.postMessage({ type: 'watch', url: target.url });
}

async function showSelection(target, message) {
  const [tab] = await tabs.query({ active: true, windowId: target.windowId });
  if (active !== target || tab?.id !== target.tabId) return;
  await scripting.executeScript({
    target: { tabId: target.tabId, documentIds: [target.documentId] },
    func: showDoubaoSelection,
    args: [target.url, message],
    injectImmediately: true,
  });
}

const update = () => void refresh().catch(() => {});
action.onClicked.addListener(() => void runtime.openOptionsPage());
runtime.onStartup.addListener(update);
runtime.onInstalled.addListener(update);
tabs.onActivated.addListener(update);
tabs.onUpdated.addListener((id, changes, tab) => {
  if (tab.active && changes.status === 'complete') update();
});
tabs.onRemoved.addListener(tabId => {
  if (active?.tabId === tabId) stopWatching();
});
windows.onFocusChanged.addListener(windowId => {
  if (windowId === windows.WINDOW_ID_NONE) {
    revision++;
    stopWatching();
  } else {
    update();
  }
});
webNavigation.onCommitted.addListener(({ tabId, frameId }) => {
  if (frameId === 0 && active?.tabId === tabId) {
    revision++;
    stopWatching();
  }
});
permissions.onAdded.addListener(update);
permissions.onRemoved.addListener(update);
