const { extension, permissions, runtime, tabs } = globalThis.chrome;
const siteOrigins = ['http://*/*', 'https://*/*'];
const fileOrigin = 'file:///*';
const byId = id => document.getElementById(id);
const host = 'io.github.maj1nze.pdfluent';

async function refresh() {
  const [web, fileSwitch, local, companion] = await Promise.all([
    permissions.contains({ origins: siteOrigins }),
    extension.isAllowedFileSchemeAccess(),
    permissions.contains({ origins: [fileOrigin] }),
    runtime.sendNativeMessage(host, { type: 'status' }).catch(() => null),
  ]);
  byId('sites').textContent = web ? '在线 PDF 访问已授权。' : '允许扩展接收在线 PDF 的选区。';
  byId('grant-sites').hidden = web;
  byId('open-details').hidden = fileSwitch;
  byId('grant-file').hidden = !fileSwitch || local;
  byId('files').textContent = fileSwitch && local
    ? '本地 PDF 访问已授权。'
    : '本地 PDF 需要在扩展详情中启用「允许访问文件网址」。';
  byId('companion').textContent = companion?.authorized
    ? 'macOS 辅助程序已就绪。'
    : companion
      ? '请在 macOS 系统设置的「隐私与安全性」→「辅助功能」中授权 PDFluent。'
      : '请先安装 PDFluent 的 macOS 辅助程序。';
}

byId('grant-sites').addEventListener('click', async () => {
  await permissions.request({ origins: siteOrigins }).catch(() => false);
  await refresh();
});
byId('grant-file').addEventListener('click', async () => {
  await permissions.request({ origins: [fileOrigin] }).catch(() => false);
  await refresh();
});
byId('open-details').addEventListener('click', () => {
  void tabs.create({ url: 'chrome://extensions/?id=' + runtime.id });
});
byId('recheck').addEventListener('click', () => void refresh());
window.addEventListener('focus', () => void refresh());
await refresh();
