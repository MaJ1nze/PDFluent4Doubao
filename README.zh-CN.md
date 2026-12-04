<div align="center">

<img src="./public/favicon.svg" alt="PDFluent" width="72" />

<h1>PDFluent</h1>

**在 Chrome 原生 PDF 阅读器中，用豆包划词翻译。**

[![最新版本](https://img.shields.io/github/v/release/MaJ1nze/PDFluent4Doubao?style=flat-square&color=304c40)](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest)
![macOS](https://img.shields.io/badge/macOS-Apple%20silicon%20%2B%20Intel-304c40?style=flat-square&logo=apple&logoColor=white)
![Chrome 151+](https://img.shields.io/badge/Chrome-151%2B-4285F4?style=flat-square&logo=googlechrome&logoColor=white)
[![下载量](https://img.shields.io/github/downloads/MaJ1nze/PDFluent4Doubao/total?style=flat-square&color=64756b)](https://github.com/MaJ1nze/PDFluent4Doubao/releases)

**[↓ 下载 macOS 版](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-macOS.zip)** · [历史版本](https://github.com/MaJ1nze/PDFluent4Doubao/releases) · [English](./README.md)

</div>

## 目录

- [效果演示](#效果演示)
- [安装说明](#安装说明)
- [如何使用](#如何使用)
- [常见问题](#常见问题)

## 效果演示

拖选一段文字，松手后弹出豆包官方浮条。 [打开截图中的 arXiv 论文](https://arxiv.org/pdf/2606.29472)

<p align="center">
  <a href="./docs/images/pdfluent-toolbar.webp"><img src="./docs/images/pdfluent-toolbar.webp" alt="Chrome 原生 PDF 阅读器在选中文字上方显示豆包官方浮条" width="820" /></a>
</p>

## 安装说明

需要 **macOS**、**Chrome 151 或以上版本**和**豆包官方扩展**。下载包里包含 Chrome 扩展和适用于 Apple 芯片、Intel Mac 的辅助程序。

<details>
<summary>让 Codex 协助安装</summary>

把下面这段话发给能操作你电脑的 Codex。

~~~text
请根据 https://github.com/MaJ1nze/PDFluent4Doubao 的 README，
下载最新 macOS 发布包并安装 PDFluent。请带我完成 Chrome 权限和
macOS 辅助功能授权，再用 README 链接的 arXiv 论文验证松手后出现
豆包官方浮条，以及点击「翻译」后在原标签页显示中文。
~~~

</details>

### 第一步 · 加载 Chrome 扩展

在 Chrome 商店安装[豆包官方扩展](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo?hl=zh-CN)。下载 [PDFluent-macOS.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/latest/download/PDFluent-macOS.zip)，解压到一个固定位置。

打开 `chrome://extensions`，开启「开发者模式」，点「加载已解压的扩展程序」并选择解压后的 `extension` 文件夹。复制 PDFluent 卡片上的**扩展 ID**。

### 第二步 · 安装辅助程序

在解压后的 `PDFluent` 文件夹中打开终端，把命令里的 `YOUR_EXTENSION_ID` 换成上一步复制的 ID 后运行。

~~~sh
sh install.sh YOUR_EXTENSION_ID
~~~

脚本会安装 `~/Applications/PDFluent.app`，并在 Chrome 中为该扩展 ID 注册辅助程序。

### 第三步 完成授权

1. 打开 macOS「系统设置」→「隐私与安全性」→「辅助功能」，添加并启用 `~/Applications/PDFluent.app`。
2. 在 Chrome 的扩展菜单点击 **PDFluent**。在选项页授权在线 PDF，确认页面显示「macOS 辅助程序已就绪」。
3. 使用**本地 PDF**时，在 Chrome 扩展详情中分别给 **PDFluent** 和**豆包**开启「允许访问文件网址」，然后在 PDFluent 选项中授权本地 PDF。这项 Chrome 权限适用于浏览器打开的本地文件页面。

## 如何使用

| 阅读场景 | 打开方式 |
| --- | --- |
| arXiv 或其他在线 PDF 直链 | 在 Chrome 直接打开 PDF 链接。 |
| Mac 上保存的本地 PDF | 为两个扩展开启文件网址访问后，在 Chrome 打开文件。 |

选中一段可划选的文字，松手后点击浮条里的「翻译」。渲染、缩放、批注和打印由 Chrome 处理，译文由豆包显示在同一标签页。

## 常见问题

<details>
<summary>如何给本地 PDF 启用划词浮条？</summary>

确认 PDFluent 和豆包的「允许访问文件网址」均已开启，再检查 PDFluent 选项中是否显示「本地 PDF 访问已授权」。授权后重新打开 PDF。

</details>

<details>
<summary>PDFluent 提示 macOS 辅助程序未就绪</summary>

确认 `~/Applications/PDFluent.app` 已安装，并在「辅助功能」中启用。如果更新后授权失效，从列表移除旧的 PDFluent 条目，再添加当前的 App。回到 PDFluent 选项页点「重新检查」。

发布包里的 App 使用 Ad-hoc 签名。如果 macOS 拦截了下载的 App，可以按下方说明在本机从源码构建。 [Apple 下载应用说明](https://support.apple.com/zh-cn/102445)

</details>

<details>
<summary>为什么还需要一个 Mac 辅助程序？</summary>

辅助程序通过 macOS 辅助功能接口读取 Chrome 原生 PDF 里的文字选区，再用 Chrome 本机消息通道把文字和位置交给扩展。点击「翻译」后，由豆包官方扩展处理。 [Chrome 本机消息接口](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)

</details>

<details>
<summary>扫描版 PDF 怎么读？</summary>

PDFluent 读取的是 Chrome 中可选中的文字。如果 PDF 每一页都是扫描图片，可以先用 OCR 添加文字层，再划选需要翻译的内容。

</details>

<details>
<summary>从源码构建并安装</summary>

准备 **Node.js 22.13 或以上版本**和 **Xcode 命令行工具**。在 Chrome 加载仓库中的 `extension` 文件夹，复制扩展 ID。在项目目录打开终端，运行下面的命令，再完成[授权步骤](#第三步-完成授权)。

~~~sh
npm run install:macos -- YOUR_EXTENSION_ID
~~~

</details>

反馈问题时，请附上 Chrome 和 macOS 版本，并说明出现在在线 PDF 还是本地 PDF。 [GitHub Issues](https://github.com/MaJ1nze/PDFluent4Doubao/issues)
