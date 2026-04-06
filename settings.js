const claudeSection = document.getElementById('section-claude');
const openaiSection = document.getElementById('section-openai');
const aiProviderSection = document.getElementById('section-ai-provider');
const claudeKeyInput = document.getElementById('claude-key');
const openaiKeyInput = document.getElementById('openai-key');
const claudeModelSelect = document.getElementById('claude-model');
const openaiModelSelect = document.getElementById('openai-model');
const statusMsg = document.getElementById('status-msg');

let L = LOCALES['zh-TW'];

loadSettings();

// Language radio — apply translations immediately on change
document.querySelectorAll('input[name="language"]').forEach(radio => {
  radio.addEventListener('change', () => {
    const lang = document.querySelector('input[name="language"]:checked').value;
    L = LOCALES[lang] || LOCALES['zh-TW'];
    applyTranslations();
  });
});

// Mode radio toggle
document.querySelectorAll('input[name="mode"]').forEach(radio => {
  radio.addEventListener('change', updateVisibility);
});

// Provider radio toggle
document.querySelectorAll('input[name="aiProvider"]').forEach(radio => {
  radio.addEventListener('change', updateVisibility);
});

// Toggle password visibility
document.querySelectorAll('.btn-toggle-vis').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    input.type = input.type === 'password' ? 'text' : 'password';
  });
});

document.getElementById('btn-save').addEventListener('click', saveSettings);
document.getElementById('btn-test').addEventListener('click', testConnection);

async function loadSettings() {
  const { settings = {} } = await chrome.storage.local.get('settings');

  const lang = settings.language || 'zh-TW';
  L = LOCALES[lang] || LOCALES['zh-TW'];

  const langRadio = document.querySelector(`input[name="language"][value="${lang}"]`);
  if (langRadio) langRadio.checked = true;

  if (settings.mode) {
    const modeRadio = document.querySelector(`input[name="mode"][value="${settings.mode}"]`);
    if (modeRadio) modeRadio.checked = true;
  }
  if (settings.aiProvider) {
    const providerRadio = document.querySelector(`input[name="aiProvider"][value="${settings.aiProvider}"]`);
    if (providerRadio) providerRadio.checked = true;
  }
  if (settings.claudeApiKey) claudeKeyInput.value = settings.claudeApiKey;
  if (settings.openaiApiKey) openaiKeyInput.value = settings.openaiApiKey;
  if (settings.claudeModel) claudeModelSelect.value = settings.claudeModel;
  if (settings.openaiModel) openaiModelSelect.value = settings.openaiModel;

  applyTranslations();
  updateVisibility();
}

function applyTranslations() {
  document.getElementById('settings-title').textContent = L.settingsTitle;
  document.getElementById('label-language').textContent = L.settingsLanguage;
  document.getElementById('label-mode').textContent = L.settingsMode;
  document.getElementById('label-mode-basic').textContent = L.modeBasicLabel;
  document.getElementById('desc-mode-basic').textContent = L.modeBasicDesc;
  document.getElementById('label-mode-ai').textContent = L.modeAILabel;
  document.getElementById('desc-mode-ai').textContent = L.modeAIDesc;
  document.getElementById('label-provider').textContent = L.settingsProvider;
  document.getElementById('desc-claude').textContent = L.claudeDesc;
  document.getElementById('desc-openai').textContent = L.openaiDesc;
  document.getElementById('label-claude-key').textContent = L.claudeApiKey;
  document.getElementById('label-openai-key').textContent = L.openaiApiKey;
  document.getElementById('label-claude-model').textContent = L.model;
  document.getElementById('label-openai-model').textContent = L.model;
  document.getElementById('hint-claude-prefix').textContent = L.getKeyFrom;
  document.getElementById('hint-claude-suffix').textContent = L.getKeyLink;
  document.getElementById('hint-openai-prefix').textContent = L.getKeyFrom;
  document.getElementById('hint-openai-suffix').textContent = L.getKeyLink;
  document.getElementById('btn-toggle-claude').title = L.showHide;
  document.getElementById('btn-toggle-openai').title = L.showHide;
  document.getElementById('btn-save').textContent = L.saveSettings;
  document.getElementById('btn-test').textContent = L.testConnection;
}

function updateVisibility() {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const isAI = mode === 'ai';

  aiProviderSection.style.display = isAI ? 'block' : 'none';

  if (isAI) {
    const provider = document.querySelector('input[name="aiProvider"]:checked').value;
    claudeSection.style.display = provider === 'claude' ? 'block' : 'none';
    openaiSection.style.display = provider === 'openai' ? 'block' : 'none';
  } else {
    claudeSection.style.display = 'none';
    openaiSection.style.display = 'none';
  }
}

async function saveSettings() {
  const language = document.querySelector('input[name="language"]:checked').value;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const provider = document.querySelector('input[name="aiProvider"]:checked').value;

  const settings = {
    language,
    mode,
    aiProvider: provider,
    claudeApiKey: claudeKeyInput.value.trim(),
    openaiApiKey: openaiKeyInput.value.trim(),
    claudeModel: claudeModelSelect.value,
    openaiModel: openaiModelSelect.value
  };

  await chrome.storage.local.set({ settings });
  showStatus(L.settingsSaved, 'success');
}

async function testConnection() {
  showStatus(L.testingConnection, '');

  try {
    const result = await chrome.runtime.sendMessage({ action: 'test-connection' });

    if (result.error) {
      showStatus(L.connectionFailed + result.error, 'error');
    } else {
      showStatus(`${L.connectionSuccess} (${result.provider})`, 'success');
    }
  } catch (err) {
    showStatus(L.connectionFailed + err.message, 'error');
  }
}

function showStatus(msg, type) {
  statusMsg.textContent = msg;
  statusMsg.className = 'status-msg' + (type ? ' ' + type : '');
}
