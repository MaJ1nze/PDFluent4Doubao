# PDFluent

[简体中文](README.zh-CN.md)

Open an arXiv paper, another direct PDF link, or a local PDF in Chrome and select text to translate it with your browser extension. PDFluent opens the document automatically in the current tab and keeps its page layout. Doubao provides the translation popup.

## Install

1. Use Chrome 151 or later and install [Doubao](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo).
2. Download [PDFluent.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent.zip) and extract it.
3. Open `chrome://extensions`, turn on **Developer mode**, and select **Load unpacked**. Choose the folder containing `manifest.json`.

Open a [sample paper](https://arxiv.org/pdf/1706.03762) or a local PDF, select text, and choose **Translate** in Doubao. The download uses the hosted reader and needs no local server or API key.

## PDF support

PDFluent handles PDFs the browser opens in a full tab. Scanned pages need a text layer from OCR. Embedded PDFs and sites with their own document preview are handled by the site or browser. The reader renders files in the browser with [PDF.js](https://github.com/mozilla/pdf.js), and your translation extension processes selected text under its own settings.
