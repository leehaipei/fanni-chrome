# 翻你 / Fan Ni

[中文说明](#中文说明) · [English](#english)

---

## 中文说明

### 项目简介

**翻你**是一个用于网页划词翻译的 Chrome 浏览器扩展，基于 Manifest V3 开发。用户选中网页中的文字并通过右键菜单调用翻译后，译文会在当前页面弹出，无需跳转或打开新标签页。

翻译功能由用户自行配置的 DeepSeek API Key 提供支持。翻译方向可自动识别中文和英文；翻译单个常用英文单词时，会尽量附带 IPA 音标及同词根词形。

### 技术栈

- React 19
- TypeScript
- Vite 8
- HeroUI 3
- Tailwind CSS 4
- Lucide React
- Chrome Manifest V3
- Chrome 扩展 API：`contextMenus`、`storage`、`activeTab` 和 `scripting`
- DeepSeek Chat Completions API

### 项目目的

- 在阅读英文或中文网页时快速查看划选文字的译文。
- 将翻译结果直接显示在当前页面，减少页面跳转和复制粘贴。
- 让用户自行管理 DeepSeek API Key 和翻译提示词。
- 在本地浏览器中保存配置，不建立独立的翻你后端服务。
- 开源后供用户检查、构建和二次开发。

### 安全与隐私

- 翻你不会收集、上传或留存用户的浏览记录、翻译记录或个人信息。
- 翻你没有后端服务器，不会单独建立账户或上传用户配置。
- API Key、自定义提示词和 Token 显示选项保存在当前浏览器的 Chrome 扩展本地存储中。
- 翻译时，选中的文字会直接发送到用户所配置的 DeepSeek API，由 DeepSeek 处理翻译请求。
- 翻译请求不会经过翻你自建服务器，但文字和提示词会按 DeepSeek API 的处理规则发送至 DeepSeek。用户应同时遵循 DeepSeek 的服务条款和隐私政策。
- 不会保存译文历史。重新打开或刷新页面后，除浏览器本地保存的配置外，翻译内容不会由翻你继续留存。

如果以开发预览模式运行，API Key 等配置保存在当前浏览器的 `localStorage` 中；加载为 Chrome 扩展时，则保存在 Chrome 扩展的本地存储中。

### 安装和使用说明

#### 重要：保留解压后的安装目录

**安装包解压后，解压得到的所有内容都必须保留，不能删除其中的文件或文件夹，也不能移动、重命名或更换位置。**

Chrome 加载“已解压的扩展程序”后，浏览器会依赖原解压目录中的 `manifest.json`、脚本、页面资源和图标运行。删除、移动或更改解压目录会导致扩展无法加载、弹窗无法打开或右键翻译功能失效。

建议：

1. 将压缩包解压到一个稳定、不会被清理的位置，例如以纯 ASCII 字符命名的独立扩展目录。
2. 加载扩展后不要删除解压目录。
3. 不要把解压目录移动到其他位置。
4. 升级时，先下载新安装包并解压到新的稳定位置，再在 Chrome 中更新已加载目录；不要边运行边删除旧目录中的文件。

#### 方式一：安装发布的解压包

1. 获取翻你发布的安装压缩包。
2. 将压缩包完整解压到固定位置，例如：
   - Windows：`C:\Tools\fan-ni\`
   - macOS：`~/Applications/fan-ni/`
3. 解压后确认包含浏览器扩展的主目录，并确认其中至少存在以下内容：
   - `manifest.json`
   - `background.js`
   - `index.html`
   - `config-entry.html`
   - `icon.png`
   - `assets/` 文件夹
4. 打开 Chrome，在地址栏输入 `chrome://extensions`。
5. 打开右上角的“开发者模式”。
6. 点击“加载已解压的扩展程序”。
7. 在文件选择窗口中选择解压目录中实际用于加载的 `dist` 文件夹。
8. 确认翻你出现在扩展列表中且没有报错。
9. 建议将翻你固定到 Chrome 工具栏，以便快速打开配置页。

> 注意：应选择压缩包解压后生成的 `dist` 文件夹，不要只选择压缩包本身，也不要在加载后删除或移动整个解压目录。

#### 配置 API Key

1. 点击 Chrome 工具栏中的翻你图标。
2. 点击或直接进入弹出的配置页面。
3. 在“DeepSeek API Key”输入框中填写自己的 API Key。
4. 可选择编辑“翻译提示词”：
   - 留空或恢复默认时使用内置提示词。
   - 自定义提示词可调整翻译方向、术语、格式或输出风格。
5. 根据需要开启或关闭“显示 Token 消耗”。
6. 点击“保存设置”。

API Key 本身不会用于翻你以外的项目功能，也不会由翻你服务器收集。

#### 使用划词翻译

1. 打开任意允许浏览器扩展运行的网页。
2. 用鼠标选中要翻译的中文或英文文字。
3. 右键选中文字。
4. 在右键菜单中选择“使用翻你翻译所选内容”。
5. 翻译弹窗会显示在当前页面上方：
   - 上方区域显示原文。
   - 下方区域显示译文。
6. 按 `Esc`、点击弹窗外区域或点击关闭按钮可关闭弹窗。
7. 若开启了 Token 消耗显示，可在弹窗底部查看本次请求的 Token 数量。

### 浏览器限制

Chrome 网页商店受限页面、浏览器内部页面或由浏览器自身管理的页面可能不允许扩展注入右键翻译弹窗。例如，扩展通常无法在 `chrome://` 页面、部分安全页面或其他浏览器限制页面中运行。

### 本地开发

#### 环境要求

- Node.js 和 npm
- Chrome 浏览器

#### 安装依赖

```bash
npm install
```

#### 配置页面热更新预览

```bash
npm run dev
```

浏览器打开终端输出的地址，通常是 `http://127.0.0.1:5173`。此模式主要用于预览配置页面；浏览器右键菜单只有加载为扩展后才会生效。

#### 构建扩展

```bash
npm run build
```

构建产物会生成在 `dist/` 目录。加载到 Chrome 时选择该目录。

#### 以源码加载 Chrome 扩展

1. 完成构建。
2. 打开 `chrome://extensions`。
3. 启用“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择项目中的 `dist/` 文件夹。
6. 修改源码后重新运行 `npm run build`，再在扩展管理页面点击翻你卡片上的刷新按钮。

构建后同样不要删除、移动或重命名已加载的 `dist/` 所在目录。

### 常见问题

**右键菜单没有翻你选项**

- 确认扩展已启用。
- 在 `chrome://extensions` 中刷新翻你扩展。
- 确认当前网页允许扩展运行。
- 确认加载的是包含最新 `manifest.json` 的 `dist/` 目录。

**弹窗无法加载或扩展被禁用**

- 检查解压目录是否仍存在且没有移动。
- 不要删除 `dist/` 中的 `manifest.json`、`index.html`、脚本或资源。
- 在扩展管理页面重新选择解压目录。

**提示请先配置 API Key**

- 打开翻你配置页，填写有效的 DeepSeek API Key，然后保存。

**提示请求失败或网络错误**

- 检查网络连接。
- 确认 API Key 有效且账户余额可用。
- 确认所使用的 DeepSeek API 服务可从当前网络访问。

**升级后看不到新内容**

- 执行 `npm run build` 或重新解压新版安装包。
- 在 `chrome://extensions` 中刷新扩展。
- 建议关闭旧页面并重新打开目标网页。

---

## English

### Overview

**Fan Ni** is a Chrome browser extension for translating selected text on web pages. It uses Chrome Manifest V3 and displays the result in a popup on the current page, without opening a new tab or navigating away.

Translation is powered by a DeepSeek API Key configured by the user. Chinese and English are detected automatically. For a common English word, the extension may also show IPA pronunciation and useful related word forms.

### Technology Stack

- React 19
- TypeScript
- Vite 8
- HeroUI 3
- Tailwind CSS 4
- Lucide React
- Chrome Manifest V3
- Chrome APIs: `contextMenus`, `storage`, `activeTab`, and `scripting`
- DeepSeek Chat Completions API

### Project Purpose

- Translate selected text quickly while browsing Chinese or English pages.
- Show translated text on the current page instead of requiring navigation or copy-and-paste.
- Let users manage their own DeepSeek API Key and translation prompt.
- Keep settings in the browser without maintaining a separate Fan Ni backend.
- Provide source code that can be reviewed, built, and extended after open-source publication.

### Security and Privacy

- Fan Ni does not collect, upload, or retain browsing history, translation history, or personal information.
- Fan Ni has no backend server and does not create accounts or upload user settings.
- The API Key, custom prompt, and token-display preference are stored only in Chrome extension local storage.
- When a translation is requested, the selected text is sent directly to the DeepSeek API configured by the user.
- The text and prompt do not pass through a Fan Ni server, but they are processed by DeepSeek according to DeepSeek's API and privacy policies. Users should also review DeepSeek's terms and privacy documentation.
- Fan Ni does not retain translation history. Translation results disappear with the popup and are not stored by Fan Ni.

In development-preview mode, settings are stored in browser `localStorage`. When loaded as a Chrome extension, settings are stored in Chrome extension local storage.

### Installation and Usage

#### Important: Keep the Extracted Installation Directory

**After extracting the installation archive, every extracted file and folder must be retained. Do not delete, move, rename, or relocate any part of the extracted installation directory.**

Chrome loads an unpacked extension directly from the original directory. It relies on `manifest.json`, scripts, HTML pages, icons, and assets in that location. Deleting or moving the directory may cause the extension to stop loading, prevent the popup from opening, or disable the context-menu translation action.

Recommendations:

1. Extract the archive into a stable location that is not automatically cleaned, such as a dedicated application or documents folder.
2. Do not delete the extracted directory after loading the extension.
3. Do not move the directory to another location.
4. For upgrades, extract the new package into a stable location and update the unpacked extension in Chrome. Do not delete files from the old directory while it is in use.

#### Install a Release Package

1. Obtain the Fan Ni release archive.
2. Extract the complete archive into a permanent location, for example:
   - Windows: `C:\Tools\fan-ni\`
   - macOS: `~/Applications/fan-ni/`
3. Confirm that the extracted package contains the browser-extension build directory.
4. Open Chrome and navigate to `chrome://extensions`.
5. Enable “Developer mode” in the upper-right corner.
6. Click “Load unpacked”.
7. Select the extracted package's `dist` folder.
8. Confirm that Fan Ni appears in the extension list without errors.
9. Optionally pin Fan Ni to the Chrome toolbar for quick access to settings.

> Select the `dist` folder, not the archive file itself. After loading, keep the complete extracted directory intact and unchanged.

#### Configure the API Key

1. Click the Fan Ni icon in the Chrome toolbar.
2. Open the settings popup.
3. Enter a valid API Key in the “DeepSeek API Key” field.
4. Optionally edit “Translation prompt”:
   - Leave it blank or choose “Restore default” to use the built-in prompt.
   - A custom prompt can adjust translation direction, terminology, formatting, or output style.
5. Enable or disable “Show Token usage” as needed.
6. Click “Save settings”.

#### Translate Selected Text

1. Open a webpage that allows browser extensions to run.
2. Select the Chinese or English text you want to translate.
3. Right-click the selection.
4. Choose “使用翻你翻译所选内容” (“Translate the selection with Fan Ni”).
5. A popup will appear over the current page:
   - The upper area shows the source text.
   - The lower area shows the translation.
6. Close it with `Esc`, by clicking outside the popup, or with the close button.
7. If enabled, the popup footer shows the request's token usage.

### Browser Restrictions

Chrome and websites may prevent extensions from running on certain pages. Fan Ni may not work on `chrome://` pages, Chrome-protected pages, or other pages that block extension injection.

### Local Development

#### Requirements

- Node.js and npm
- Google Chrome

#### Install Dependencies

```bash
npm install
```

#### Preview the Settings Page

```bash
npm run dev
```

Open the URL printed by Vite, normally `http://127.0.0.1:5173`. This mode is mainly for the settings page. The browser context menu is available only after the project is loaded as an extension.

#### Build the Extension

```bash
npm run build
```

The build output is written to `dist/`. Select this directory in Chrome.

#### Load the Source in Chrome

1. Build the project.
2. Open `chrome://extensions`.
3. Enable “Developer mode”.
4. Click “Load unpacked”.
5. Select the project's `dist/` directory.
6. After source changes, run `npm run build` again and click the refresh button on the Fan Ni extension card.

Do not delete or move the loaded `dist/` directory after loading it.

### Troubleshooting

**The context menu item does not appear**

- Confirm that Fan Ni is enabled.
- Reload Fan Ni from `chrome://extensions`.
- Confirm that the current webpage allows browser extensions.
- Confirm that the loaded directory contains the latest `manifest.json`.

**The popup does not load or the extension is disabled**

- Verify that the extracted directory still exists and has not been moved.
- Do not delete `manifest.json`, `index.html`, scripts, icons, or assets from `dist/`.
- Reload or reselect the unpacked directory in Chrome's extension manager.

**The extension says to configure an API Key**

- Open Fan Ni settings, enter a valid DeepSeek API Key, and save it.

**The request fails or a network error appears**

- Check your internet connection.
- Confirm that the API Key is valid and the account has available balance.
- Confirm that the DeepSeek API endpoint is reachable from the current network.

**Changes are not visible after an upgrade**

- Run `npm run build` or extract the latest release package.
- Reload the extension at `chrome://extensions`.
- Close the old tab and reopen the target webpage.
