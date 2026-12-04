# PDFluent

[简体中文](README.zh-CN.md)

Drag to select text in Chrome’s built-in PDF viewer. Release the mouse to open Doubao’s selection toolbar, then choose Translate to read the result in the same tab. Chrome handles rendering, zoom, annotations, and printing.

## Install

PDFluent requires Chrome 151 or later on macOS and the official Doubao extension. The download includes the Chrome extension and a companion for Apple silicon and Intel Macs.

[Download PDFluent-macOS.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/download/v0.5.0/PDFluent-macOS.zip) · [Get Doubao for Chrome](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo)

1. Unzip the download to a folder you can keep. In `chrome://extensions`, enable **Developer mode**, select **Load unpacked**, and pick the `extension` folder.
2. Copy the PDFluent ID shown in Chrome. Open Terminal in the extracted `PDFluent` folder and run this command with that ID.

   ```sh
   sh install.sh YOUR_EXTENSION_ID
   ```

3. In **System Settings → Privacy & Security → Accessibility**, add and enable `~/Applications/PDFluent.app`. Open PDFluent’s extension options and grant access to online PDFs.
4. To translate local files, enable **Allow access to file URLs** in Chrome’s extension details for both PDFluent and Doubao. Then grant local PDF access in PDFluent’s options. The file URL setting applies to local file pages opened in Chrome.

The bundled app has an ad-hoc signature. If macOS blocks the downloaded app, you can build it locally using the instructions below. [Apple’s guide to downloaded apps](https://support.apple.com/en-us/102445)

## Use

Open a direct PDF link or a local PDF with selectable text in Chrome. Select a passage, release the mouse, and click **Translate** in the Doubao toolbar. [Sample arXiv paper](https://arxiv.org/pdf/2606.29472)

The companion handles mouse release and selection only while Chrome’s active tab is a built-in PDF view. The selected text passes to PDFluent through Chrome’s native messaging channel. Doubao handles translation when you choose Translate. [Chrome native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)

## Build from source

With Node.js 22.13 or later and the Xcode command line tools installed, load the repository’s `extension` folder in Chrome and run `npm run install:macos -- YOUR_EXTENSION_ID`. Then grant the same Accessibility and Chrome permissions.

If macOS asks for Accessibility access again after an update, remove the old PDFluent entry from the Accessibility list and add the current app.
