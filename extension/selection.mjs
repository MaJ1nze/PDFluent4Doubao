export async function showDoubaoSelection(url, { text, bounds, viewport, pointer }) {
  if (document.contentType !== 'application/pdf' || location.href.split('#')[0] !== url || !document.hasFocus()) return;
  if (bounds?.length !== 4 || viewport?.length !== 4 || viewport[2] <= 0 || viewport[3] <= 0 ||
      !bounds.every(Number.isFinite) || !viewport.every(Number.isFinite) || !text.trim()) return;

  const selection = getSelection();
  if (!selection) return;
  const id = 'pdfluent-selection';
  document.getElementById(id)?.remove();
  const mirror = document.createElement('span');
  mirror.id = id;
  mirror.setAttribute('aria-hidden', 'true');
  mirror.textContent = text;
  mirror.style.cssText = 'position:fixed;display:inline-block;pointer-events:none;opacity:0;white-space:pre;transform-origin:0 0;font:16px sans-serif;';

  const scaleX = innerWidth / viewport[2];
  const scaleY = innerHeight / viewport[3];
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const x = clamp((bounds[0] - viewport[0]) * scaleX, 1, innerWidth - 12);
  const y = clamp((bounds[1] - viewport[1]) * scaleY, 1, innerHeight - 12);
  const width = clamp(bounds[2] * scaleX, 10, innerWidth - x - 1);
  const height = clamp(bounds[3] * scaleY, 10, innerHeight - y - 1);
  mirror.style.left = `${x}px`;
  mirror.style.top = `${y}px`;
  document.body.append(mirror);
  const mirrorBounds = mirror.getBoundingClientRect();
  mirror.style.transform = `scale(${width / Math.max(1, mirrorBounds.width)}, ${height / Math.max(1, mirrorBounds.height)})`;

  const hasPointer = pointer?.length === 2 && pointer.every(Number.isFinite);
  const endX = hasPointer ? clamp((pointer[0] - viewport[0]) * scaleX, x + 1, x + width - 1) : x + width - 1;
  const endY = hasPointer ? clamp((pointer[1] - viewport[1]) * scaleY, y + 1, y + height - 1) : y + height / 2;
  const point = (type, clientX, buttons) => mirror.dispatchEvent(new PointerEvent(type, {
    bubbles: true, composed: true, cancelable: true, pointerId: 1, pointerType: 'mouse',
    isPrimary: true, button: 0, buttons, clientX, clientY: endY,
  }));
  const startX = endX < x + width / 2 ? x + width - 1 : x + 1;
  point('pointerdown', startX, 1);
  const range = document.createRange();
  range.selectNodeContents(mirror);
  selection.removeAllRanges();
  selection.addRange(range);
  await new Promise(resolve => requestAnimationFrame(resolve));
  if (!mirror.isConnected || !document.hasFocus()) return;
  point('pointermove', endX, 1);
  point('pointerup', endX, 0);
}
