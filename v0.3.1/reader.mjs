import { AnnotationMode, getDocument, GlobalWorkerOptions } from './pdfjs/build/pdf.mjs';
import { EventBus, LinkTarget, PDFLinkService, PDFViewer } from './pdfjs/web/pdf_viewer.mjs';
import { incomingPdf } from './handoff.mjs';
import { installOcr } from './ocr.mjs';

const pdfAsset = path => new URL(`./pdfjs/${path}`, import.meta.url).href;
GlobalWorkerOptions.workerSrc = pdfAsset('build/pdf.worker.mjs');
const byId = id => document.getElementById(id);
const container = byId('viewer-container');
const eventBus = new EventBus();
const linkService = new PDFLinkService({
  eventBus,
  externalLinkTarget: LinkTarget.BLANK,
  externalLinkRel: 'noopener noreferrer',
});
const viewer = new PDFViewer({
  container,
  eventBus,
  linkService,
  enablePermissions: true,
  annotationMode: AnnotationMode.DISABLE,
});
linkService.setViewer(viewer);

const fileInput = byId('file-input');
const filename = byId('filename');
const tools = byId('reader-tools');
const welcome = byId('welcome');
const status = byId('status');
const pageInput = byId('page');
const previous = byId('previous');
const next = byId('next');
function setStatus(message, source = 'reader') {
  if (source === 'ocr' && !status.hidden && status.dataset.source !== source) return;
  status.dataset.source = source;
  status.textContent = message;
  status.hidden = !message;
}

let loadingTask;
let openVersion = 0;
let documentReady = false;
let initialPage = 1;

function updatePageControls(pageNumber) {
  pageInput.value = pageNumber;
  previous.disabled = pageNumber <= 1;
  next.disabled = pageNumber >= viewer.pagesCount;
}
eventBus.on('pagesinit', () => {
  viewer.currentScaleValue = 'page-width';
  documentReady = true;
  tools.hidden = false;
  pageInput.max = viewer.pagesCount;
  byId('page-total').textContent = '/ ' + viewer.pagesCount;
  viewer.currentPageNumber = Math.min(initialPage, viewer.pagesCount);
  updatePageControls(viewer.currentPageNumber);
  setStatus('');
});
eventBus.on('pagechanging', ({ pageNumber }) => {
  if (documentReady) updatePageControls(pageNumber);
});
installOcr(viewer, eventBus, message => setStatus(message, 'ocr'));

async function openPdf(file, pageNumber = 1) {
  if (!file || (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf')) {
    setStatus('请选择一份 PDF 文件。');
    return;
  }
  const version = ++openVersion;
  initialPage = pageNumber;
  documentReady = false;
  tools.hidden = true;
  welcome.hidden = true;
  filename.textContent = file.name;
  viewer.setDocument(null);
  linkService.setDocument(null);
  setStatus('正在打开 PDF…');

  const previousLoad = loadingTask;
  loadingTask = undefined;
  try {
    await previousLoad?.destroy().catch(() => {});
    const data = new Uint8Array(await file.arrayBuffer());
    if (version !== openVersion) return;

    const task = getDocument({
      data,
      cMapUrl: pdfAsset('cmaps/'),
      cMapPacked: true,
      standardFontDataUrl: pdfAsset('standard_fonts/'),
      iccUrl: pdfAsset('iccs/'),
      wasmUrl: pdfAsset('wasm/'),
      isEvalSupported: false,
      enableXfa: false,
    });
    loadingTask = task;
    task.onPassword = (updatePassword, reason) => {
      if (version !== openVersion) return;
      const password = window.prompt(reason === 2 ? '密码有误，请重新输入。' : '这份 PDF 需要打开密码。');
      if (password) updatePassword(password);
      else void task.destroy();
    };
    const pdf = await task.promise;
    if (version !== openVersion) return;
    linkService.setDocument(pdf);
    viewer.setDocument(pdf);
    try {
      history.replaceState({ pdf: { file, page: pageNumber } }, '');
    } catch {}
  } catch (error) {
    if (version !== openVersion) return;
    welcome.hidden = false;
    filename.textContent = '';
    setStatus(error.name === 'InvalidPDFException' ? '文件无法解析，请确认它是有效的 PDF。' : '无法打开此 PDF，请重新选择文件。');
  }
}

for (const id of ['open-file', 'welcome-open']) {
  byId(id).addEventListener('click', () => fileInput.click());
}
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  fileInput.value = '';
  if (file) void openPdf(file);
});
previous.addEventListener('click', () => viewer.previousPage());
next.addEventListener('click', () => viewer.nextPage());
pageInput.addEventListener('change', () => {
  if (!documentReady) return;
  const requested = Number(pageInput.value);
  if (requested >= 1 && requested <= viewer.pagesCount && Number.isInteger(requested)) {
    viewer.currentPageNumber = requested;
  }
  updatePageControls(viewer.currentPageNumber);
});
byId('zoom-out').addEventListener('click', () => viewer.decreaseScale());
byId('zoom-in').addEventListener('click', () => viewer.increaseScale());
byId('fit-width').addEventListener('click', () => { viewer.currentScaleValue = 'page-width'; });

const dropOverlay = byId('drop-overlay');
let dragDepth = 0;
document.addEventListener('dragenter', event => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  dragDepth++;
  dropOverlay.hidden = false;
});
document.addEventListener('dragover', event => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) dropOverlay.hidden = true;
});
document.addEventListener('drop', event => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragDepth = 0;
  dropOverlay.hidden = true;
  void openPdf(event.dataTransfer.files[0]);
});

if (incomingPdf) {
  setStatus('正在接收 PDF…');
  const result = await incomingPdf;
  if (!openVersion) {
    if (result?.file instanceof File) void openPdf(result.file, result.page);
    else setStatus('未能接收 PDF。请重新打开原来的 PDF 链接或文件。');
  }
}
