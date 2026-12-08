# 翻你 / Fan Ni

<p align="center">
  <img src="./icon.png" alt="Fan Ni logo" width="128" />
</p>

[中文说明](#中文说明) · [English](#english)

---

## 中文说明

### 项目简介

**翻你**是一个 Chrome 划词翻译扩展。选中网页文字并点击右键菜单，即可在当前页面查看中英文翻译。

- 技术栈：React、TypeScript、Vite、HeroUI、Chrome Manifest V3
- 使用 DeepSeek API；默认模型为 `deepseek-flash`，可在设置中选择其他可用模型。
- 翻译常见英文单词时可显示音标和相关词形。

### 隐私与安全

- 翻你不收集或留存浏览记录、翻译内容或个人信息，也没有自建后端。
- API Key 和偏好设置保存在当前浏览器中。
- 翻译时，选中文字和 API Key 会直接发送给 DeepSeek；打开设置页时，已保存的 API Key 也会用于向 DeepSeek 刷新模型列表。请求不会经过翻你服务器。
- DeepSeek 如何处理请求请参阅其服务条款和隐私政策。

### 安装与使用

1. 从 GitHub **Releases** 下载最新压缩包并完整解压，例如解压到 `C:\Tools\fan-ni\`。
2. 打开 Chrome 的 `chrome://extensions`，启用“开发者模式”，点击“加载已解压的扩展程序”，选择解压后得到的 `dist` 文件夹。
3. **解压目录必须保留在原位置；不要删除、移动或重命名。** Chrome 需要从该目录加载扩展文件。
4. 点击工具栏中的翻你图标并填写 DeepSeek API Key。首次填写后点击“刷新模型列表”；之后每次打开设置页都会自动刷新。选择模型并保存，默认模型为 `deepseek-flash`。
5. 在网页选中文字，右键选择“使用翻你翻译所选内容”。首段译文到达前显示“翻译中”；之后译文逐步显示并带有光标，输出完成后光标消失。可直接拖动弹窗；固定后点击弹窗外不会关闭。也可从底栏复制译文；开启 Token 显示后会显示模型和用量。

### 贡献与发布

本项目采用 [MIT License](./LICENSE)。欢迎通过 fork 和 Pull Request（PR）贡献代码或文档。请从其他分支向 `main` 发起 PR，不要直接推送到 `main`。要发布新版本，请在 PR 中将 `public/manifest.json` 的 `version` 改为目标版本（例如 `0.1.5`）；版本必须高于最新 Release。PR 合并后，GitHub Actions 会使用该版本号创建 Release 并发布压缩包。未修改版本号时只构建，不发布新版本。

### 本地构建

```bash
npm install
npm run build
```

构建产物位于 `dist/`。

---

## English

### About

**Fan Ni** is a Chrome extension for translating selected text. Select text, use the context menu, and view the Chinese-English translation on the current page.

- Built with React, TypeScript, Vite, HeroUI, and Chrome Manifest V3.
- Uses the DeepSeek API. The default model is `deepseek-flash`; other available models can be selected in settings.
- Common English words may include pronunciation and related word forms.

### Privacy and Security

- Fan Ni does not collect or retain browsing history, translations, or personal information. It has no backend server.
- Your API Key and preferences are stored in your browser.
- For translation, selected text and your API Key are sent directly to DeepSeek. When settings open, the saved API Key is also used to refresh the model list. Requests do not pass through a Fan Ni server.
- See DeepSeek's terms and privacy policy for how it handles API requests.

### Install and Use

1. Download the latest archive from GitHub **Releases** and extract it completely to a stable location, for example `C:\Tools\fan-ni\`.
2. Open `chrome://extensions` in Chrome, enable **Developer mode**, click **Load unpacked**, and select the extracted `dist` folder.
3. **Keep the extracted directory in its original location. Do not delete, move, or rename it.** Chrome loads the extension files from that directory.
4. Click the Fan Ni toolbar icon and enter your DeepSeek API Key. Click “刷新模型列表” the first time; afterward, the list refreshes whenever settings open. Choose a model and save. The default is `deepseek-flash`.
5. Select text on a webpage and choose “使用翻你翻译所选内容” from the context menu. A loading indicator appears until the first text arrives; the translation then streams with a cursor that disappears when output is complete. Pin and drag the popup or copy the translation from the footer; enable token display to see the model and usage.

### Contributing and Releases

This project is licensed under the [MIT License](./LICENSE). Contributions are welcome via fork and Pull Request (PR). Open a PR from a separate branch to `main`; do not push directly to `main`. To publish a release, set `version` in `public/manifest.json` to the desired version in the PR (for example, `0.1.5`). It must be higher than the latest release. After the PR is merged, GitHub Actions uses that exact version for the GitHub Release and archive. If the version is unchanged, the extension is built but no release is published.

### Build Locally

```bash
npm install
npm run build
```

The build output is in `dist/`.
