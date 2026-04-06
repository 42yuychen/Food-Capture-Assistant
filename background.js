// === Import Locales ===
importScripts('locales.js');

// === Context Menu & Command Setup ===

console.log('[Food Capture] Service Worker loaded');

chrome.runtime.onInstalled.addListener(() => {
  console.log('[Food Capture] onInstalled fired');
  updateContextMenu();
});

// Update context menu when settings change (e.g. language)
chrome.storage.onChanged.addListener((changes) => {
  if (changes.settings) updateContextMenu();
});

async function updateContextMenu() {
  const lang = await getCurrentLocale();
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'activate-capture',
      title: t('contextMenuTitle', lang),
      contexts: ['page', 'image']
    });
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'activate-capture') {
    activateCaptureInTab(tab.id);
  }
});

chrome.commands.onCommand.addListener((command) => {
  console.log('[Food Capture] command received:', command);
  if (command === 'activate-capture') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs.length > 0) {
        const tab = tabs[0];
        if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('edge://'))) {
          console.warn('[Food Capture] cannot run on restricted page:', tab.url);
          return;
        }
        activateCaptureInTab(tab.id);
      } else {
        console.error('[Food Capture] no active tab found');
      }
    });
  }
});

function activateCaptureInTab(tabId) {
  chrome.tabs.sendMessage(tabId, { action: 'activate-capture' }, (response) => {
    if (chrome.runtime.lastError) {
      // Content script not loaded — inject manually
      chrome.scripting.executeScript({
        target: { tabId },
        files: ['locales.js', 'content.js']
      }).then(() => {
        chrome.scripting.insertCSS({
          target: { tabId },
          files: ['content.css']
        });
        setTimeout(() => {
          chrome.tabs.sendMessage(tabId, { action: 'activate-capture' });
        }, 100);
      }).catch(err => {
        console.error('[Food Capture] script injection failed:', err);
      });
    }
  });
}

// === Message Handler ===

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'capture-and-analyze') {
    const tabId = sender.tab ? sender.tab.id : msg.tabId;
    if (!tabId) return;
    handleCaptureAndAnalyze(tabId, msg.rect, msg.tooltipPosition);
    sendResponse({ ok: true });
  } else if (msg.action === 're-analyze') {
    handleReAnalyze(msg.id).then(result => sendResponse(result));
    return true;
  } else if (msg.action === 'popup-capture') {
    activateCaptureInTab(msg.tabId);
    sendResponse({ ok: true });
  } else if (msg.action === 'open-foodlist') {
    chrome.tabs.create({ url: chrome.runtime.getURL('foodlist.html') });
    sendResponse({ ok: true });
  } else if (msg.action === 'test-connection') {
    testAPIConnection().then(result => sendResponse(result));
    return true;
  }
});

// === Capture & Analyze Flow ===

async function handleCaptureAndAnalyze(tabId, rect, tooltipPosition) {
  try {
    chrome.tabs.sendMessage(tabId, {
      action: 'show-loading',
      position: tooltipPosition
    });

    // Capture visible tab
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });

    // Crop image in service worker using OffscreenCanvas
    const croppedDataUrl = await cropImage(dataUrl, rect);

    // Generate thumbnail
    const thumbnailDataUrl = await generateThumbnail(croppedDataUrl, 200);

    // Analyze food
    const { settings = {} } = await chrome.storage.local.get('settings');
    const mode = settings.mode || 'basic';

    let analysisResult;
    if (mode === 'ai') {
      analysisResult = await analyzeWithAI(settings, croppedDataUrl);
    } else {
      analysisResult = await analyzeWithDemo();
    }

    if (analysisResult.error) {
      chrome.tabs.sendMessage(tabId, {
        action: 'show-error',
        error: analysisResult.error,
        position: tooltipPosition
      });
      return;
    }

    // Save to storage
    const entry = {
      id: crypto.randomUUID(),
      image: thumbnailDataUrl,
      items: analysisResult.items,
      createdAt: new Date().toISOString(),
      isFavorite: false
    };
    await saveFoodEntry(entry);

    // Show result tooltip
    chrome.tabs.sendMessage(tabId, {
      action: 'show-result',
      data: entry,
      position: tooltipPosition
    });
  } catch (err) {
    console.error('[Food Capture] capture error:', err);
    const lang = await getCurrentLocale();
    chrome.tabs.sendMessage(tabId, {
      action: 'show-error',
      error: t('captureFailed', lang) + err.message,
      position: tooltipPosition
    });
  }
}

// === Image Processing ===

async function cropImage(dataUrl, rect) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob, rect.x, rect.y, rect.width, rect.height);
  const canvas = new OffscreenCanvas(rect.width, rect.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const croppedBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  return blobToBase64(croppedBlob);
}

async function generateThumbnail(dataUrl, maxSize) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);

  let w = bitmap.width;
  let h = bitmap.height;
  if (w > maxSize || h > maxSize) {
    const scale = maxSize / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const thumbBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.7 });
  return blobToBase64(thumbBlob);
}

async function resizeForAPI(dataUrl, maxSize = 1024) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);

  let w = bitmap.width;
  let h = bitmap.height;
  if (w <= maxSize && h <= maxSize) {
    bitmap.close();
    return dataUrl;
  }

  const scale = maxSize / Math.max(w, h);
  w = Math.round(w * scale);
  h = Math.round(h * scale);

  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const resizedBlob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 });
  return blobToBase64(resizedBlob);
}

async function blobToBase64(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return `data:${blob.type};base64,${base64}`;
}

// === Food Analysis ===

const FOOD_ANALYSIS_PROMPT = `Analyze the food items visible in this image. For each food item, provide detailed information.

Respond ONLY with a JSON object in this exact format, no other text:
{
  "items": [
    {
      "nameCn": "中文名稱",
      "nameEn": "English name",
      "type": "ingredient 或 dish",
      "quantity": "估計數量含單位",
      "calories": 估計熱量數字,
      "recipes": [
        {
          "name": "料理名稱",
          "instructions": "簡短 1-2 句做法說明",
          "time": "預估時間（如 30 分鐘）",
          "difficulty": "easy/medium/hard"
        }
      ]
    }
  ]
}

規則：
- "type" 必須是 "ingredient"（食材）或 "dish"（成品料理）
- "calories" 必須是數字（單位 kcal）
- 每個食物至少提供 3 道建議料理
- 料理名稱和做法請用中文
- 如果圖片中沒有食物，回傳 {"items": [], "error": "未偵測到食物"}`;

async function analyzeWithAI(settings, imageDataUrl) {
  const provider = settings.aiProvider || 'claude';
  const resizedDataUrl = await resizeForAPI(imageDataUrl);

  if (provider === 'openai') {
    return callOpenAIVision(settings.openaiApiKey, resizedDataUrl, settings.openaiModel);
  } else {
    return callClaudeVision(settings.claudeApiKey, resizedDataUrl, settings.claudeModel);
  }
}

async function callClaudeVision(apiKey, imageDataUrl, model) {
  if (!apiKey) {
    return { error: '請先在設定頁面輸入 Claude API Key' };
  }

  const base64Data = imageDataUrl.replace(/^data:image\/\w+;base64,/, '');
  const mediaType = imageDataUrl.match(/^data:(image\/\w+);/)[1];

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model || 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64Data }
            },
            { type: 'text', text: FOOD_ANALYSIS_PROMPT }
          ]
        }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return { error: `Claude API 錯誤 (${response.status}): ${err}` };
    }

    const data = await response.json();
    const text = data.content[0].text;
    return parseFoodResponse(text);
  } catch (err) {
    return { error: 'Claude API 呼叫失敗：' + err.message };
  }
}

async function callOpenAIVision(apiKey, imageDataUrl, model) {
  if (!apiKey) {
    return { error: '請先在設定頁面輸入 OpenAI API Key' };
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model || 'gpt-4o',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: imageDataUrl } },
            { type: 'text', text: FOOD_ANALYSIS_PROMPT }
          ]
        }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return { error: `OpenAI API 錯誤 (${response.status}): ${err}` };
    }

    const data = await response.json();
    const text = data.choices[0].message.content;
    return parseFoodResponse(text);
  } catch (err) {
    return { error: 'OpenAI API 呼叫失敗：' + err.message };
  }
}

function parseFoodResponse(text) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found');
    const parsed = JSON.parse(jsonMatch[0]);

    if (parsed.error) {
      return { error: parsed.error };
    }

    if (!parsed.items || !Array.isArray(parsed.items)) {
      return { error: '回應格式錯誤：缺少 items 陣列' };
    }

    return parsed;
  } catch (e) {
    return { error: 'AI 回應解析失敗：' + text.substring(0, 200) };
  }
}

// === Demo Mode ===

const MOCK_FOODS = [
  {
    items: [{
      nameCn: '蘋果', nameEn: 'Apple', type: 'ingredient',
      quantity: '1 顆（約 200g）', calories: 104,
      recipes: [
        { name: '蘋果派', instructions: '將蘋果切片拌入肉桂糖，鋪在派皮上烘烤至金黃', time: '60 分鐘', difficulty: 'medium' },
        { name: '蘋果沙拉', instructions: '蘋果切丁搭配核桃、芹菜與優格醬拌勻', time: '10 分鐘', difficulty: 'easy' },
        { name: '焦糖蘋果', instructions: '將糖煮成焦糖，裹上整顆蘋果後冷卻', time: '20 分鐘', difficulty: 'easy' }
      ]
    }]
  },
  {
    items: [{
      nameCn: '白飯', nameEn: 'Steamed Rice', type: 'dish',
      quantity: '1 碗（約 200g）', calories: 260,
      recipes: [
        { name: '蛋炒飯', instructions: '熱油炒蛋，加入白飯與蔥花大火快炒，以醬油調味', time: '10 分鐘', difficulty: 'easy' },
        { name: '日式飯糰', instructions: '趁熱將飯捏成三角形，中間包入鮭魚或梅子餡料', time: '15 分鐘', difficulty: 'easy' },
        { name: '韓式拌飯', instructions: '白飯上鋪各式蔬菜、肉片與煎蛋，加辣醬拌勻', time: '30 分鐘', difficulty: 'medium' }
      ]
    }]
  },
  {
    items: [{
      nameCn: '雞胸肉', nameEn: 'Chicken Breast', type: 'ingredient',
      quantity: '1 片（約 170g）', calories: 280,
      recipes: [
        { name: '香煎雞胸', instructions: '雞胸肉以鹽、黑胡椒醃漬後，中火煎至兩面金黃熟透', time: '20 分鐘', difficulty: 'easy' },
        { name: '雞肉凱薩沙拉', instructions: '煎好的雞胸切片，搭配蘿蔓生菜、麵包丁與凱薩醬', time: '15 分鐘', difficulty: 'easy' },
        { name: '宮保雞丁', instructions: '雞胸切丁過油，與花生、乾辣椒爆炒，加入宮保醬汁', time: '25 分鐘', difficulty: 'medium' }
      ]
    }]
  },
  {
    items: [{
      nameCn: '生菜沙拉', nameEn: 'Green Salad', type: 'dish',
      quantity: '1 份（約 150g）', calories: 80,
      recipes: [
        { name: '凱薩沙拉', instructions: '加入帕瑪森起司、麵包丁與凱薩醬拌勻', time: '10 分鐘', difficulty: 'easy' },
        { name: '和風沙拉', instructions: '淋上和風醬油醋醬，搭配海苔絲與白芝麻', time: '10 分鐘', difficulty: 'easy' },
        { name: '希臘沙拉', instructions: '加入番茄、黃瓜、橄欖與菲達起司，淋橄欖油', time: '10 分鐘', difficulty: 'easy' }
      ]
    }]
  },
  {
    items: [{
      nameCn: '披薩', nameEn: 'Pizza', type: 'dish',
      quantity: '1 片（約 120g）', calories: 300,
      recipes: [
        { name: '瑪格麗特披薩', instructions: '麵團抹上番茄醬，鋪莫扎瑞拉起司與新鮮羅勒，高溫烘烤', time: '30 分鐘', difficulty: 'medium' },
        { name: '披薩吐司', instructions: '吐司抹番茄醬，鋪起司與配料，烤箱烤至起司融化', time: '10 分鐘', difficulty: 'easy' },
        { name: '炸披薩捲', instructions: '將披薩麵團包入餡料捲起，油炸至金黃酥脆', time: '25 分鐘', difficulty: 'medium' }
      ]
    }]
  }
];

async function analyzeWithDemo() {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 800));
  const idx = Math.floor(Math.random() * MOCK_FOODS.length);
  return { items: MOCK_FOODS[idx].items };
}

// === Re-analyze ===

async function handleReAnalyze(entryId) {
  const { foods = [] } = await chrome.storage.local.get('foods');
  const entry = foods.find(f => f.id === entryId);
  if (!entry) return { error: '找不到此項目' };

  const { settings = {} } = await chrome.storage.local.get('settings');
  const mode = settings.mode || 'basic';

  let result;
  if (mode === 'ai' && entry.image) {
    result = await analyzeWithAI(settings, entry.image);
  } else {
    result = await analyzeWithDemo();
  }

  if (result.error) return result;

  // Update entry
  entry.items = result.items;
  await chrome.storage.local.set({ foods });
  return { ok: true, items: result.items };
}

// === Test Connection ===

async function testAPIConnection() {
  const { settings = {} } = await chrome.storage.local.get('settings');
  const provider = settings.aiProvider || 'claude';

  if (provider === 'claude') {
    if (!settings.claudeApiKey) return { error: '未設定 Claude API Key' };
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': settings.claudeApiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: settings.claudeModel || 'claude-sonnet-4-20250514',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'hi' }]
        })
      });
      if (!response.ok) {
        const err = await response.text();
        return { error: `Claude API 錯誤 (${response.status}): ${err}` };
      }
      return { ok: true, provider: 'Claude' };
    } catch (err) {
      return { error: '連線失敗：' + err.message };
    }
  } else {
    if (!settings.openaiApiKey) return { error: '未設定 OpenAI API Key' };
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.openaiApiKey}`
        },
        body: JSON.stringify({
          model: settings.openaiModel || 'gpt-4o',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'hi' }]
        })
      });
      if (!response.ok) {
        const err = await response.text();
        return { error: `OpenAI API 錯誤 (${response.status}): ${err}` };
      }
      return { ok: true, provider: 'OpenAI' };
    } catch (err) {
      return { error: '連線失敗：' + err.message };
    }
  }
}

// === Storage ===

async function saveFoodEntry(entry) {
  const { foods = [] } = await chrome.storage.local.get('foods');
  foods.unshift(entry);
  await chrome.storage.local.set({ foods });
}
