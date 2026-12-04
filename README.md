<div align="center">

<img src="./public/favicon.svg" alt="PDFluent" width="72" />

<h1>PDFluent</h1>

**Doubao’s selection toolbar in Chrome’s built-in PDF viewer.**

[![Latest release](https://img.shields.io/github/v/release/MaJ1nze/PDFluent4Doubao?style=flat-square&color=304c40)](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest)
![macOS](https://img.shields.io/badge/macOS-Apple%20silicon%20%2B%20Intel-304c40?style=flat-square&logo=apple&logoColor=white)
![Chrome 151+](https://img.shields.io/badge/Chrome-151%2B-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
[![GitHub downloads](https://img.shields.io/github/downloads/MaJ1nze/PDFluent4Doubao/total?style=flat-square&color=64756b)](https://github.com/MaJ1nze/PDFluent4Doubao/releases)

**[↓ Download for macOS](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-macOS.zip)** · [All releases](https://github.com/MaJ1nze/PDFluent4Doubao/releases) · [简体中文](./README.zh-CN.md)

</div>

## Contents

- [Demo](#demo)
- [Installation](#installation)
- [Use](#use)
- [FAQ](#faq)

## Demo

Doubao’s toolbar appears above the selected text when you release the mouse. [Open the arXiv paper shown below](https://arxiv.org/pdf/2606.29472)

<p align="center">
  <a href="./docs/images/pdfluent-toolbar.webp"><img src="./docs/images/pdfluent-toolbar.webp" alt="Doubao’s official toolbar above selected text in Chrome’s built-in PDF viewer" width="820" /></a>
</p>

## Installation

You need **macOS**, **Chrome 151 or later** and the official Doubao extension. The download includes the Chrome extension and a macOS companion app for both Apple silicon and Intel.

<details>
<summary>Install with help from Codex</summary>

Paste this into a Codex chat with access to your Mac.

~~~text
Install PDFluent on my Mac using the README and latest release at
https://github.com/MaJ1nze/PDFluent4Doubao.
Walk me through the Accessibility and Chrome permissions. Use the linked
arXiv paper to verify that releasing a selection opens Doubao’s toolbar
and that Translate shows the result in the same tab.
~~~

</details>

### 1. Load the Chrome extension

Install [Doubao for Chrome](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo). Download and unzip [PDFluent-macOS.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-macOS.zip) to a folder you can keep.

Open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select the extracted `extension` folder. Copy the **ID** from the PDFluent card.

### 2. Install the companion app

Open Terminal in the extracted `PDFluent` folder. Replace `YOUR_EXTENSION_ID` with the ID you copied, then run the command.

~~~sh
sh install.sh YOUR_EXTENSION_ID
~~~

The script installs `~/Applications/PDFluent.app` and registers it with Chrome for that extension ID.

### 3. Grant access

1. In **System Settings → Privacy & Security → Accessibility**, add and enable `~/Applications/PDFluent.app`.
2. Click **PDFluent** in Chrome’s extension menu. Click **授权在线 PDF** (allow online PDFs) and check for **macOS 辅助程序已就绪** (companion ready).
3. For **local PDFs**, enable **Allow access to file URLs** in the Chrome extension details for both **PDFluent** and **Doubao**. Then click **授权本地 PDF** in PDFluent’s options. This Chrome permission applies to local file pages you open in the browser.

## Use

| What you want to read | How to open it |
| --- | --- |
| An arXiv paper or another direct PDF link | Open the PDF link directly in Chrome. |
| A PDF saved on your Mac | Open it in Chrome after granting file URL access to both extensions. |

Drag across selectable text and release the mouse. Click **Translate** in the toolbar. Chrome handles rendering, zoom, annotations, and printing, and Doubao displays the translation in the same tab.

## FAQ

<details>
<summary>How do I enable the toolbar on local PDFs?</summary>

Check **Allow access to file URLs** in the extension details for both PDFluent and Doubao, then check **local PDF access** in PDFluent’s options. Reopen the PDF after granting access.

</details>

<details>
<summary>PDFluent says the macOS companion is unavailable</summary>

Check that `~/Applications/PDFluent.app` exists and is enabled under **Accessibility**. If macOS reports a permissions issue after an update, remove the previous PDFluent entry and add the current app. Click **重新检查** (recheck) in PDFluent’s options.

The downloadable app has an ad-hoc signature. If macOS blocks it, build the app locally with the instructions below. [Apple’s guide to downloaded apps](https://support.apple.com/en-us/102445)

</details>

<details>
<summary>Why does PDFluent include a Mac app?</summary>

The companion reads your selection from Chrome’s PDF viewer using macOS Accessibility. It passes the text and its position to PDFluent through Chrome’s native messaging channel. Doubao’s extension performs the translation when you click **Translate**. [Chrome native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)

</details>

<details>
<summary>How do I read a scanned PDF?</summary>

PDFluent uses text that can be selected in Chrome. For a scan made entirely of images, apply OCR to add a text layer before selecting a passage.

</details>

<details>
<summary>Build and install from source</summary>

With **Node.js 22.13+** and the **Xcode command line tools** installed, load the repository’s `extension` folder in Chrome and copy the extension ID. Open Terminal in the repository and run the command, then complete the [permission setup](#3-grant-access).

~~~sh
npm run install:macos -- YOUR_EXTENSION_ID
~~~

</details>

Report an issue with your Chrome and macOS versions and whether it happened on an online or local PDF. [GitHub Issues](https://github.com/MaJ1nze/PDFluent4Doubao/issues)
