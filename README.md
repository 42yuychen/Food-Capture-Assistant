# Food Capture Assistant

A Chrome Extension that lets you capture food images from any webpage, analyze them with AI (or demo mode), and get detailed information including food type, estimated calories, and suggested recipes.

## Features

- **Screenshot Capture** — Select any area on a webpage via keyboard shortcut (`Alt+G`) or right-click context menu
- **Dual Analysis Mode**
  - **Demo Mode** — Works without API key, returns sample food data
  - **AI Mode** — Uses Claude Vision or OpenAI Vision API for real food recognition
- **Analysis Results** — For each food item:
  - Chinese & English name
  - Type: Ingredient or Dish
  - Estimated quantity & calories
  - 3+ suggested recipes with instructions, time, and difficulty (★☆☆ to ★★★)
- **Food List** — Card-based UI with three tabs: Today / All / Favorites
- **Card Actions** — Edit, Delete, Favorite, Re-analyze
- **Bilingual UI** — Switch between Traditional Chinese and English in Settings
- **Local Storage** — All data saved locally via `chrome.storage.local`

## Installation

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the `Food Capture Assistant` folder
5. The extension icon appears in your toolbar

## Usage

1. **Capture**: Press `Alt+G` or right-click → "Capture Food Image" on any page
2. **Select**: Drag to draw a rectangle around the food area
3. **Result**: A tooltip shows the analysis result; data is saved automatically
4. **View**: Click the extension icon → "Food List" to see all captures
5. **Settings**: Configure language, analysis mode, and API keys

## Settings

- **Language**: Traditional Chinese / English
- **Analysis Mode**: Demo (no key needed) or AI
- **AI Provider**: Claude (Anthropic) or OpenAI
- **Model Selection**: Choose from available vision models

## Tech Stack

- Chrome Extension Manifest V3
- Vanilla JavaScript (no frameworks)
- `OffscreenCanvas` for in-worker image cropping
- Claude Vision API / OpenAI Vision API
- `chrome.storage.local` for persistence

## File Structure

```
Food Capture Assistant/
├── manifest.json        # Extension configuration
├── background.js        # Service worker (capture, crop, AI, storage)
├── content.js           # Page overlay & tooltips
├── content.css          # Overlay & tooltip styles
├── locales.js           # i18n strings (zh-TW, en)
├── foodlist.html/js/css # Food list page with tabs & cards
├── settings.html/js/css # Settings page
├── popup.html/js/css    # Extension popup
└── icons/               # Extension icons (16, 48, 128px)
```

---

# Food Capture Assistant（食物擷取助手）

一款 Chrome 擴充功能，讓你在任何網頁上框選食物圖片，透過 AI（或 Demo 模式）分析，取得食物種類、估計熱量與建議料理等詳細資訊。

## 功能特色

- **框選截圖** — 透過快捷鍵（`Alt+G`）或右鍵選單，在任何網頁上框選擷取
- **雙模式分析**
  - **Demo 模式** — 不需 API Key，回傳範例食物資料
  - **AI 模式** — 使用 Claude Vision 或 OpenAI Vision API 進行真實食物辨識
- **分析結果** — 每項食物包含：
  - 中文與英文名稱
  - 類型：食材或成品料理
  - 粗估數量與熱量
  - 至少 3 道建議料理，含做法、時間、難度（★☆☆ 到 ★★★）
- **食物列表** — 卡片式 UI，三個分頁：今日 / 全部 / 收藏
- **卡片操作** — 訂正、刪除、收藏、重新分析
- **雙語介面** — 在設定頁面切換繁體中文與英文
- **本機儲存** — 所有資料透過 `chrome.storage.local` 儲存於本機

## 安裝方式

1. 下載或 clone 此專案
2. 開啟 Chrome，前往 `chrome://extensions`
3. 開啟右上角的 **開發人員模式**
4. 點選 **載入未封裝項目**，選擇 `Food Capture Assistant` 資料夾
5. 擴充功能圖示會出現在工具列

## 使用方式

1. **擷取**：按 `Alt+G` 或右鍵 →「擷取食物圖片」
2. **框選**：拖曳滑鼠畫出矩形，選取食物區域
3. **結果**：浮層顯示分析結果，資料自動儲存
4. **瀏覽**：點擊擴充功能圖示 →「食物列表」查看所有紀錄
5. **設定**：調整語言、分析模式與 API Key

## 設定項目

- **語言**：繁體中文 / English
- **分析模式**：Demo（免 Key）或 AI
- **AI 服務**：Claude (Anthropic) 或 OpenAI
- **模型選擇**：可選擇不同的視覺模型

## 技術架構

- Chrome Extension Manifest V3
- 原生 JavaScript（無框架）
- `OffscreenCanvas` 在 Service Worker 中裁切圖片
- Claude Vision API / OpenAI Vision API
- `chrome.storage.local` 本機儲存

## 檔案結構

```
Food Capture Assistant/
├── manifest.json        # 擴充功能設定
├── background.js        # Service Worker（擷取、裁切、AI、儲存）
├── content.js           # 頁面遮罩與浮層
├── content.css          # 遮罩與浮層樣式
├── locales.js           # 多語系字串（zh-TW、en）
├── foodlist.html/js/css # 食物列表頁面（分頁與卡片）
├── settings.html/js/css # 設定頁面
├── popup.html/js/css    # 擴充功能彈出視窗
└── icons/               # 擴充功能圖示（16、48、128px）
```
