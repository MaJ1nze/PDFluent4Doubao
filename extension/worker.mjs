import { showDoubaoSelection } from './selection.mjs';

const { action, permissions, runtime, scripting, tabs, webNavigation, windows } = globalThis.chrome;
const host = 'io.github.maj1nze.pdfluent';
let revision = 0;
let probe;
let active;

function stopWatching() {
  const previous = active;
  active = undefined;
  previous?.port.disconnect();
}

function documentFor(tabId, url) {
  if (probe?.tabId !== tabId || probe.url !== url) {
    const result = scripting.executeScript({
      target: { tabId },
      func: () => document.contentType === 'application/pdf' ? location.href.split('#')[0] : null,
    }).then(([frame]) => frame, () => undefined);
    probe = { tabId, url, result };
  }
  return probe;
}

async function refresh(readyTabId) {
  const check = ++revision;
  const [tab] = await tabs.query({ active: true, lastFocusedWindow: true });
  if (check !== revision) return;

  const url = tab?.url?.split('#')[0];
  const ready = tab?.status === 'complete' || tab?.id === readyTabId || probe?.tabId === tab?.id;
  if (!ready || !Number.isInteger(tab?.id) || !/^(https?:|file:)/.test(url ?? '')) {
    stopWatching();
    return;
  }
  if (active?.tabId === tab.id && active.url === url) return;
  stopWatching();

  const document = documentFor(tab.id, url);
  const frame = await document.result;
  if (probe === document && !frame) probe = undefined;
  if (check !== revision || probe !== document || frame?.result !== url) return;

  const port = runtime.connectNative(host);
  const target = { tabId: tab.id, windowId: tab.windowId, documentId: frame.documentId, url, port };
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
  port.postMessage({ type: 'watch', url });
}

function showSelection(target, message) {
  return scripting.executeScript({
    target: { tabId: target.tabId, documentIds: [target.documentId] },
    func: showDoubaoSelection,
    args: [target.url, message],
    injectImmediately: true,
  });
}

function invalidate(tabId) {
  if (probe?.tabId === tabId) probe = undefined;
  if (active?.tabId === tabId) stopWatching();
}

function update() {
  void refresh().catch(() => {});
}
const permissionsChanged = () => {
  probe = undefined;
  stopWatching();
  update();
};
action.onClicked.addListener(() => void runtime.openOptionsPage());
runtime.onStartup.addListener(update);
runtime.onInstalled.addListener(update);
tabs.onActivated.addListener(({ tabId }) => {
  if (active?.tabId !== tabId) stopWatching();
  update();
});
tabs.onUpdated.addListener((tabId, changes, tab) => {
  if (changes.status === 'loading' && changes.url) invalidate(tabId);
  if (tab.active && changes.status === 'complete') update();
});
tabs.onRemoved.addListener(invalidate);
windows.onFocusChanged.addListener(windowId => {
  if (windowId === windows.WINDOW_ID_NONE) {
    revision++;
    stopWatching();
    return;
  }
  if (active?.windowId !== windowId) stopWatching();
  update();
});
webNavigation.onCommitted.addListener(({ tabId, frameId }) => {
  if (frameId === 0) invalidate(tabId);
});
webNavigation.onDOMContentLoaded.addListener(({ tabId, frameId }) => {
  if (frameId === 0) void refresh(tabId).catch(() => {});
});
permissions.onAdded.addListener(permissionsChanged);
permissions.onRemoved.addListener(permissionsChanged);
