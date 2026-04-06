(async () => {
  const { settings = {} } = await chrome.storage.local.get('settings');
  const lang = settings.language || 'zh-TW';
  const L = LOCALES[lang] || LOCALES['zh-TW'];

  // Apply translations
  document.getElementById('popup-title').textContent = L.popupTitle;
  document.getElementById('popup-hint').textContent = L.popupHint;
  document.getElementById('label-capture').textContent = L.popupCapture;
  document.getElementById('label-foodlist').textContent = L.popupFoodList;
  document.getElementById('label-settings').textContent = L.popupSettings;

  // Mode indicator
  const mode = settings.mode || 'basic';
  const indicator = document.getElementById('mode-indicator');
  if (mode === 'ai') {
    const provider = settings.aiProvider || 'claude';
    indicator.textContent = `${L.modeAI}（${provider === 'claude' ? 'Claude' : 'OpenAI'}）`;
    indicator.classList.add('mode-ai');
  } else {
    indicator.textContent = L.modeDemo;
    indicator.classList.add('mode-basic');
  }
})();

document.getElementById('btn-capture').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    await chrome.runtime.sendMessage({ action: 'popup-capture', tabId: tab.id });
  }
  window.close();
});

document.getElementById('btn-foodlist').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('foodlist.html') });
  window.close();
});

document.getElementById('btn-settings').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('settings.html') });
  window.close();
});
