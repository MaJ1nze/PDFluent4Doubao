# PDFluent

[English](README.md)

直接打开 arXiv 论文、其他网站的 PDF 链接或本地 PDF。PDFluent 会在当前标签页保留原排版，划选文字后就能用你装好的翻译扩展。

## 安装

1. 安装你常用的翻译扩展。Chrome 151+ 和 Brave 1.100+ 使用 [PDFluent.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent.zip)，Edge 158+ 使用 [PDFluent-Edge.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-Edge.zip)。[Chrome 豆包](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo?hl=zh-CN) · [Edge 豆包](https://microsoftedge.microsoft.com/addons/detail/capohkkfagimodmlpnahjoijgoocdjhd)
2. 解压安装包。打开 `chrome://extensions`、`brave://extensions` 或 `edge://extensions`。启用**开发者模式**，选择**加载未打包的扩展程序**，选中有 `manifest.json` 的文件夹。
3. 照常打开 PDF，划选文字后使用翻译扩展。[arXiv 示例论文](https://arxiv.org/pdf/1706.03762)

## 支持范围

- 实测豆包和 Simple Translate 在 Chrome 与 Edge 返回译文。DeepL 在 Chrome、Simple Translate 在 Brave 也返回了译文。
- 没有文字层的英文扫描页会在浏览器内识别，支持双栏排版。进入扫描页时才加载 OCR 模型。
- 基于 Chromium 157 或更新版本的浏览器，可以在扩展选项开启**在网页内打开嵌入的 PDF**。实测 Simple Translate 可以在网页框架内翻译。豆包可在独立标签页使用。[Chromium MIME 处理接口](https://developer.chrome.com/docs/extensions/reference/api/mimeHandler)

发布包使用在线阅读页，无需本地服务或 API Key。PDF.js 在浏览器内渲染文件，你安装的翻译扩展处理选中的文字。对于使用自有预览器的网站，可以通过它提供的 PDF 直链打开文件。[PDF.js](https://github.com/mozilla/pdf.js)
