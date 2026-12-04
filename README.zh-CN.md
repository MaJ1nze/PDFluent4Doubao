# PDFluent

[English](README.md)

在 Chrome 原生 PDF 阅读器中拖选文字，松手后弹出豆包官方划词浮条。点击「翻译」即可在同一标签页查看译文。渲染、缩放、批注和打印由 Chrome 处理。

## 安装

需要 macOS、Chrome 151 或以上版本以及豆包官方扩展。下载包包含 Chrome 扩展和适用于 Apple 芯片、Intel Mac 的辅助程序。

[下载 PDFluent-macOS.zip](https://github.com/MaJ1nze/PDFluent4Doubao/releases/download/v0.5.0/PDFluent-macOS.zip) · [安装豆包官方扩展](https://chromewebstore.google.com/detail/dbjibobgilijgolhjdcbdebjhejelffo?hl=zh-CN)

1. 解压到一个固定文件夹。在 Chrome 打开 `chrome://extensions`，开启「开发者模式」，点击「加载已解压的扩展程序」，选择 `extension` 文件夹。
2. 复制 Chrome 显示的 PDFluent 扩展 ID。在解压后的 `PDFluent` 文件夹里打开终端，把下面命令中的 `YOUR_EXTENSION_ID` 换成复制的 ID 后运行。

   ```sh
   sh install.sh YOUR_EXTENSION_ID
   ```

3. 在 macOS「系统设置」→「隐私与安全性」→「辅助功能」中添加并启用 `~/Applications/PDFluent.app`。打开 PDFluent 的扩展选项，授权在线 PDF。
4. 使用本地 PDF 时，在 Chrome 中分别给 PDFluent 和豆包开启「允许访问文件网址」，再在 PDFluent 选项里授权本地 PDF。该权限适用于 Chrome 打开的本地文件页面。

下载包内的 App 使用 Ad-hoc 签名。如果 macOS 拦截了下载的 App，可以按下方说明在本机从源码构建。 [Apple 下载应用说明](https://support.apple.com/zh-cn/102445)

## 使用

在 Chrome 打开 PDF 直链或有文字层的本地 PDF，拖选文字，松手后点击豆包浮条中的「翻译」。 [arXiv 示例论文](https://arxiv.org/pdf/2606.29472)

macOS 辅助程序只在 Chrome 的当前标签页是原生 PDF 时监测鼠标松手和选区。选区通过 Chrome 的本机消息通道传给扩展，点「翻译」后的处理由豆包官方扩展完成。[Chrome 本机消息接口](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)

## 从源码安装

准备 Node.js 22.13 或以上版本和 Xcode 命令行工具。在 Chrome 加载仓库里的 `extension` 文件夹，再运行 `npm run install:macos -- YOUR_EXTENSION_ID`，并完成与下载版相同的授权步骤。

如果更新后 macOS 要求重新授权，请从「辅助功能」列表移除原来的 PDFluent 条目，再添加当前的 App。
