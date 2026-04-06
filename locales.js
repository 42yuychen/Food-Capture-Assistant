const LOCALES = {
  'zh-TW': {
    // Popup
    popupTitle: 'Food Capture Assistant',
    popupHint: '快捷鍵：Alt+G 或右鍵選單啟動擷取',
    popupCapture: '擷取食物',
    popupFoodList: '食物列表',
    popupSettings: '設定',
    modeDemo: 'Demo 模式',
    modeAI: 'AI 模式',

    // Content script
    analyzing: '分析中...',
    addedToList: '已加入 Food List',
    noFoodDetected: '未偵測到食物',
    viewDetails: '查看詳情',
    close: '關閉',
    more: '項...',
    typeIngredient: '食材',
    typeDish: '料理',

    // Food list
    foodListTitle: '我的食物列表',
    clearAll: '清除全部',
    confirmClearAll: '確定要清除所有食物紀錄嗎？此操作無法復原。',
    tabToday: '今日',
    tabAll: '全部',
    tabFavorites: '收藏',
    emptyIcon: '🍽️',
    emptyText: '尚未擷取任何食物',
    emptyHint: '使用 Alt+G 或右鍵選單開始擷取食物圖片',
    countLabel: (tab, count) => `${tab}：${count} 筆`,
    suggestedRecipes: '建議料理',
    edit: '訂正',
    reAnalyze: '重新分析',
    reAnalyzing: '分析中...',
    delete: '刪除',
    confirmDelete: '確定要刪除這筆紀錄嗎？',
    save: '儲存',
    cancel: '取消',
    addFavorite: '加入收藏',
    removeFavorite: '取消收藏',
    reAnalyzeFailed: '重新分析失敗：',
    foodLabel: '食物',

    // Edit form labels
    labelNameCn: '中文名稱',
    labelNameEn: '英文名稱',
    labelType: '類型',
    labelQuantity: '數量',
    labelCalories: '熱量 (kcal)',

    // Difficulty
    diffEasy: '簡單',
    diffMedium: '中等',
    diffHard: '困難',

    // Settings
    settingsTitle: '設定',
    settingsLanguage: '語言 / Language',
    settingsMode: '分析模式',
    modeBasicLabel: 'Basic / Demo',
    modeBasicDesc: '回傳範例食物資料（不需要 API Key）',
    modeAILabel: 'AI 分析',
    modeAIDesc: '使用 Claude 或 OpenAI Vision API 進行食物辨識',
    settingsProvider: 'AI 服務提供者',
    claudeLabel: 'Claude (Anthropic)',
    claudeDesc: '使用 Claude Vision API 分析食物圖片',
    openaiLabel: 'OpenAI (GPT)',
    openaiDesc: '使用 OpenAI Vision API 分析食物圖片',
    claudeApiKey: 'Claude API Key',
    openaiApiKey: 'OpenAI API Key',
    model: '模型',
    getKeyFrom: '從',
    getKeyLink: '取得 API Key',
    saveSettings: '儲存設定',
    testConnection: '測試連線',
    settingsSaved: '設定已儲存',
    testingConnection: '測試連線中...',
    connectionSuccess: '連線成功！',
    connectionFailed: '連線失敗：',
    showHide: '顯示/隱藏',

    // Context menu
    contextMenuTitle: '擷取食物圖片',
    captureFailed: '擷取失敗：',

    // Background errors
    errNoClaudeKey: '請先在設定頁面輸入 Claude API Key',
    errNoOpenaiKey: '請先在設定頁面輸入 OpenAI API Key',
    errClaudeApi: 'Claude API 錯誤',
    errOpenaiApi: 'OpenAI API 錯誤',
    errClaudeCall: 'Claude API 呼叫失敗：',
    errOpenaiCall: 'OpenAI API 呼叫失敗：',
    errBadFormat: '回應格式錯誤：缺少 items 陣列',
    errParseFailed: 'AI 回應解析失敗：',
    errNotFound: '找不到此項目',
    errNoKey: '未設定',

    // Settings language options
    langZhLabel: '繁體中文',
    langZhDesc: 'Traditional Chinese',
    langEnLabel: 'English',
    langEnDesc: '英文',
  },

  'en': {
    // Popup
    popupTitle: 'Food Capture Assistant',
    popupHint: 'Shortcut: Alt+G or right-click menu to capture',
    popupCapture: 'Capture Food',
    popupFoodList: 'Food List',
    popupSettings: 'Settings',
    modeDemo: 'Demo Mode',
    modeAI: 'AI Mode',

    // Content script
    analyzing: 'Analyzing...',
    addedToList: 'Added to Food List',
    noFoodDetected: 'No food detected',
    viewDetails: 'View Details',
    close: 'Close',
    more: 'more...',
    typeIngredient: 'Ingredient',
    typeDish: 'Dish',

    // Food list
    foodListTitle: 'My Food List',
    clearAll: 'Clear All',
    confirmClearAll: 'Clear all food records? This cannot be undone.',
    tabToday: 'Today',
    tabAll: 'All',
    tabFavorites: 'Favorites',
    emptyIcon: '🍽️',
    emptyText: 'No food captured yet',
    emptyHint: 'Use Alt+G or right-click menu to capture food images',
    countLabel: (tab, count) => `${tab}: ${count} items`,
    suggestedRecipes: 'Suggested Recipes',
    edit: 'Edit',
    reAnalyze: 'Re-analyze',
    reAnalyzing: 'Analyzing...',
    delete: 'Delete',
    confirmDelete: 'Delete this record?',
    save: 'Save',
    cancel: 'Cancel',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    reAnalyzeFailed: 'Re-analysis failed: ',
    foodLabel: 'Food',

    // Edit form labels
    labelNameCn: 'Chinese Name',
    labelNameEn: 'English Name',
    labelType: 'Type',
    labelQuantity: 'Quantity',
    labelCalories: 'Calories (kcal)',

    // Difficulty
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffHard: 'Hard',

    // Settings
    settingsTitle: 'Settings',
    settingsLanguage: 'Language / 語言',
    settingsMode: 'Analysis Mode',
    modeBasicLabel: 'Basic / Demo',
    modeBasicDesc: 'Returns sample food data (no API key needed)',
    modeAILabel: 'AI Analysis',
    modeAIDesc: 'Uses Claude or OpenAI Vision API for food recognition',
    settingsProvider: 'AI Provider',
    claudeLabel: 'Claude (Anthropic)',
    claudeDesc: 'Analyze food images with Claude Vision API',
    openaiLabel: 'OpenAI (GPT)',
    openaiDesc: 'Analyze food images with OpenAI Vision API',
    claudeApiKey: 'Claude API Key',
    openaiApiKey: 'OpenAI API Key',
    model: 'Model',
    getKeyFrom: 'Get API Key from',
    getKeyLink: '',
    saveSettings: 'Save Settings',
    testConnection: 'Test Connection',
    settingsSaved: 'Settings saved',
    testingConnection: 'Testing connection...',
    connectionSuccess: 'Connection successful!',
    connectionFailed: 'Connection failed: ',
    showHide: 'Show/Hide',

    // Context menu
    contextMenuTitle: 'Capture Food Image',
    captureFailed: 'Capture failed: ',

    // Background errors
    errNoClaudeKey: 'Please enter your Claude API Key in Settings',
    errNoOpenaiKey: 'Please enter your OpenAI API Key in Settings',
    errClaudeApi: 'Claude API error',
    errOpenaiApi: 'OpenAI API error',
    errClaudeCall: 'Claude API call failed: ',
    errOpenaiCall: 'OpenAI API call failed: ',
    errBadFormat: 'Invalid response format: missing items array',
    errParseFailed: 'Failed to parse AI response: ',
    errNotFound: 'Item not found',
    errNoKey: 'Not configured',

    // Settings language options
    langZhLabel: '繁體中文',
    langZhDesc: 'Traditional Chinese',
    langEnLabel: 'English',
    langEnDesc: '英文',
  }
};

// Get current locale from storage, default to zh-TW
async function getCurrentLocale() {
  try {
    const { settings = {} } = await chrome.storage.local.get('settings');
    return settings.language || 'zh-TW';
  } catch {
    return 'zh-TW';
  }
}

function t(key, locale) {
  const strings = LOCALES[locale] || LOCALES['zh-TW'];
  return strings[key] ?? key;
}

// For use in content scripts where we need sync access
function tSync(key, localeStrings) {
  return localeStrings[key] ?? key;
}

if (typeof module !== 'undefined') {
  module.exports = { LOCALES, getCurrentLocale, t, tSync };
}
