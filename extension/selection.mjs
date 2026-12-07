export async function showDoubaoSelection(url, { text, bounds, viewport, pointer }) {
  if (document.contentType !== 'application/pdf' || location.href.split('#')[0] !== url || !document.hasFocus()) return;
  if (bounds?.length !== 4 || viewport?.length !== 4 || viewport[2] <= 0 || viewport[3] <= 0 ||
      !bounds.every(Number.isFinite) || !viewport.every(Number.isFinite) || !text.trim()) return;

  const selection = getSelection();
  if (!selection) return;

  const id = 'pdfluent-selection';
  const previous = document.getElementById(id);
  const dragBridge = Symbol.for('PDFluent.doubaoDrag');
  let drag = globalThis[dragBridge];
  if (drag?.stop || (drag?.ignoreUntil > performance.now() && previous?.textContent.trim() === text.trim())) return;

  if (!drag) {
    drag = globalThis[dragBridge] = { stop: undefined, ignoreUntil: 0 };
    window.addEventListener('pointerdown', press => {
      if (!press.isTrusted || !press.isPrimary || press.button !== 0) return;
      drag.stop?.();

      const path = press.composedPath();
      const handle = path.find(node => node instanceof Element && (
        node.matches('[data-testid="select-box-drag-marker"], [data-testid="select-bar-container"] > [class*="dragSign-"]') ||
        node === path[0] && node.matches('[data-testid="select-box-header"]')
      ));
      if (handle?.getRootNode().host?.localName !== 'doubao-ai-csui') return;

      const shield = document.createElement('div');
      shield.setAttribute('aria-hidden', 'true');
      shield.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:auto;cursor:grabbing;user-select:none;touch-action:none;';
      document.body.append(shield);

      const { pointerId, clientX, clientY } = press;
      const listeners = new AbortController();
      const options = { capture: true, passive: true, signal: listeners.signal };
      let handledByDoubao = false;
      let releaseTimer;
      let moved = false;
      let panel;
      let left;
      let top;
      let position;
      let frame;

      const trackPosition = event => {
        if (handledByDoubao) return false;
        if (!panel) {
          panel = path.find(node => node instanceof HTMLElement &&
            node.style.left.endsWith('px') && node.style.top.endsWith('px'));
          if (!panel) return false;
          left = parseFloat(panel.style.left);
          top = parseFloat(panel.style.top);
        }
        position = event;
        return true;
      };
      const place = () => {
        if (panel?.isConnected && position) {
          panel.style.left = `${left + position.clientX - clientX}px`;
          panel.style.top = `${top + position.clientY - clientY}px`;
        }
        frame = undefined;
      };
      drag.stop = () => {
        listeners.abort();
        clearTimeout(releaseTimer);
        cancelAnimationFrame(frame);
        shield.remove();
        drag.stop = undefined;
        drag.ignoreUntil = performance.now() + 400;
      };
      const end = event => {
        if (!event.isTrusted || event.pointerId !== pointerId) return;
        const distance = Math.hypot(event.clientX - clientX, event.clientY - clientY);
        if (event.type === 'pointerup' && (moved || distance >= 4) && trackPosition(event)) {
          cancelAnimationFrame(frame);
          place();
        }
        drag.stop?.();
      };
      window.addEventListener('pointerdown', event => {
        if (event !== press) return;
        handledByDoubao = event.defaultPrevented;
        event.preventDefault();
      }, { once: true, signal: listeners.signal });
      window.addEventListener('pointerup', end, options);
      window.addEventListener('pointercancel', end, options);
      shield.setPointerCapture(pointerId);
      window.addEventListener('pointermove', event => {
        if (!event.isTrusted || event.pointerId !== pointerId) return;
        if (!(event.buttons & 1)) {
          if (moved || event.clientX !== clientX || event.clientY !== clientY) {
            releaseTimer ??= setTimeout(drag.stop, 120);
          }
          return;
        }
        clearTimeout(releaseTimer);
        releaseTimer = undefined;
        moved = true;
        if (trackPosition(event)) frame ??= requestAnimationFrame(place);
      }, options);
      window.addEventListener('blur', drag.stop, { signal: listeners.signal });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) drag.stop?.();
      }, options);
    }, { capture: true, passive: true });
  }
  previous?.remove();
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
  if (drag.stop || !mirror.isConnected || !document.hasFocus()) return;
  point('pointermove', endX, 1);
  point('pointerup', endX, 0);
}
