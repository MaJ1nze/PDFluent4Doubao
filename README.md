# PDFluent

[简体中文](README.zh-CN.md)

Open an arXiv paper, another PDF link, or a local PDF. PDFluent opens it in the current tab with the original layout and selectable text, ready for your translation extension.

## Install

1. Install your translation extension. Use [PDFluent.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent.zip) with Chrome 151+ or Brave 1.100+. Use [PDFluent-Edge.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-Edge.zip) with Edge 158+. [Doubao for Chrome](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo) · [Doubao for Edge](https://microsoftedge.microsoft.com/addons/detail/capohkkfagimodmlpnahjoijgoocdjhd)
2. Extract the ZIP. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions`. Enable **Developer mode**, choose **Load unpacked**, and select the folder containing `manifest.json`.
3. Open a PDF as usual. Highlight text and use your translation extension. [Sample arXiv paper](https://arxiv.org/pdf/1706.03762)

## What works

- Doubao and Simple Translate returned translations in Chrome and Edge. DeepL worked in Chrome, and Simple Translate also worked in Brave.
- On-device OCR makes image-only English pages selectable, including two-column layouts. The model loads when you reach a scanned page.
- To keep an embedded PDF inside its web page, turn on **在网页内打开嵌入的 PDF** in the extension’s options. This requires Chromium 157 or later. Simple Translate works in this mode. Doubao works in a full tab. [Chromium MIME handler](https://developer.chrome.com/docs/extensions/reference/api/mimeHandler)

The release uses a hosted reader, so it works without a local server or API key. PDF.js renders the document in your browser. Your translation extension handles the text you select. A website that draws its own preview can open the PDF through PDFluent when it provides a direct file link. [PDF.js](https://github.com/mozilla/pdf.js)
