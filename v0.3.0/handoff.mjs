function takeIncomingPdf() {
  const transfer = new URLSearchParams(location.hash.slice(1));
  const extensionId = transfer.get('extension');
  const ticket = transfer.get('pdf');
  if (!/^[a-p]{32}$/.test(extensionId ?? '') || !ticket) return null;

  history.replaceState(null, '', location.pathname + location.search);
  const runtime = globalThis.chrome?.runtime;
  if (!runtime?.sendMessage) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      runtime.sendMessage(extensionId, { type: 'receive-pdf', ticket }, result => {
        resolve(runtime.lastError ? null : result);
      });
    } catch {
      resolve(null);
    }
  });
}

const previousPdf = history.state?.pdf;
export const incomingPdf = takeIncomingPdf() ?? (previousPdf?.file instanceof File ? Promise.resolve(previousPdf) : null);
