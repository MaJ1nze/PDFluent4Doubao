const { mimeHandler } = globalThis.browser ?? globalThis.chrome;
const mimeType = 'application/pdf';
const embedded = document.getElementById('embedded');
const status = document.getElementById('status');

try {
  const options = await mimeHandler.getMimeHandlerOptions(mimeType);
  if (typeof options.canEmbed === 'boolean') {
    embedded.checked = options.canEmbed;
    embedded.disabled = false;
  } else {
    status.textContent = '网页内嵌选项需要基于 Chromium 157 或更新版本的浏览器。';
  }
} catch {
  status.textContent = '无法读取 PDF 设置。';
}

embedded.addEventListener('change', async () => {
  embedded.disabled = true;
  status.textContent = '';
  try {
    await mimeHandler.setMimeHandlerOptions(mimeType, { canEmbed: embedded.checked });
    status.textContent = '已保存，重新打开网页后生效。';
  } catch {
    embedded.checked = !embedded.checked;
    status.textContent = '无法保存 PDF 设置。';
  } finally {
    embedded.disabled = false;
  }
});
