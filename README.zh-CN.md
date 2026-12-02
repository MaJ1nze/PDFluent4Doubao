# PDFluent

[English](README.md)

在 Chrome 打开 arXiv 论文、其他网站的 PDF 直链或本地 PDF，就可以用浏览器扩展划词翻译。PDFluent 在当前标签页自动显示文件并保留原排版，豆包负责显示译文。

## 安装

1. 使用 Chrome 151 或更新版本，安装 [豆包浏览器扩展](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo?hl=zh-CN)。
2. 下载 [PDFluent.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent.zip) 并解压。
3. 打开 `chrome://extensions`，启用**开发者模式**，选择**加载未打包的扩展程序**，选中包含 `manifest.json` 的文件夹。

打开一份 [示例论文](https://arxiv.org/pdf/1706.03762) 或本地 PDF，划选文字，在豆包菜单中点**翻译**。发布包使用在线阅读页，无需启动本地服务或配置 API Key。

## 支持范围

支持浏览器能在独立标签页直接打开的 PDF。扫描页需要 OCR 文本层。网页内嵌的 PDF 和站点自有预览页由网站或浏览器处理。阅读页用 [PDF.js](https://github.com/mozilla/pdf.js) 在浏览器内渲染文件，选中文字由你安装的翻译扩展按自身设置处理。
