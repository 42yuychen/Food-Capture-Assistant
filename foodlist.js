const foodGrid = document.getElementById('food-grid');
const emptyState = document.getElementById('empty-state');
const foodCountEl = document.getElementById('food-count');

let currentTab = 'today';
let allFoods = [];
let L = LOCALES['zh-TW'];

// Init
(async () => {
  const lang = await getCurrentLocale();
  L = LOCALES[lang] || LOCALES['zh-TW'];
  applyTranslations();
  loadFoods();
})();

function applyTranslations() {
  document.getElementById('page-title').textContent = L.foodListTitle;
  document.getElementById('btn-clear-all').textContent = L.clearAll;
  document.getElementById('tab-today').textContent = L.tabToday;
  document.getElementById('tab-all').textContent = L.tabAll;
  document.getElementById('tab-favorites').textContent = L.tabFavorites;
  document.getElementById('empty-text').textContent = L.emptyText;
  document.getElementById('empty-hint').textContent = L.emptyHint;
}

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelector('.tab.active').classList.remove('active');
    tab.classList.add('active');
    currentTab = tab.dataset.tab;
    renderFoods();
  });
});

// Clear all
document.getElementById('btn-clear-all').addEventListener('click', async () => {
  if (!confirm(L.confirmClearAll)) return;
  await chrome.storage.local.set({ foods: [] });
  loadFoods();
});

// Live updates
chrome.storage.onChanged.addListener((changes) => {
  if (changes.foods) loadFoods();
});

async function loadFoods() {
  const { foods = [] } = await chrome.storage.local.get('foods');
  allFoods = foods;
  renderFoods();
}

function getFilteredFoods() {
  if (currentTab === 'today') {
    const today = new Date().toDateString();
    return allFoods.filter(f => new Date(f.createdAt).toDateString() === today);
  } else if (currentTab === 'favorites') {
    return allFoods.filter(f => f.isFavorite);
  }
  return allFoods;
}

function renderFoods() {
  const filtered = getFilteredFoods();

  const tabLabels = { today: L.tabToday, all: L.tabAll, favorites: L.tabFavorites };
  foodCountEl.textContent = L.countLabel(tabLabels[currentTab], filtered.length);

  if (filtered.length === 0) {
    foodGrid.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  foodGrid.innerHTML = filtered.map(entry => createCardHTML(entry)).join('');
  bindCardEvents();
}

function difficultyStars(difficulty) {
  const map = { easy: 1, medium: 2, hard: 3 };
  const count = map[difficulty] || 1;
  const filled = '★'.repeat(count);
  const empty = '☆'.repeat(3 - count);
  return filled + empty;
}

function difficultyLabel(difficulty) {
  const labels = { easy: L.diffEasy, medium: L.diffMedium, hard: L.diffHard };
  return labels[difficulty] || difficulty;
}

function createCardHTML(entry) {
  const date = new Date(entry.createdAt).toLocaleDateString('zh-TW', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  });

  const items = entry.items || [];
  const itemsHtml = items.map((item, idx) => {
    const recipesHtml = (item.recipes || []).map(r => `
      <div class="recipe-item">
        <div class="recipe-header">
          <span class="recipe-name">${esc(r.name)}</span>
          <div class="recipe-meta">
            <span class="recipe-time">${esc(r.time)}</span>
            <span class="recipe-difficulty recipe-diff-${r.difficulty}" title="${esc(difficultyLabel(r.difficulty))}">
              ${difficultyStars(r.difficulty)}
            </span>
          </div>
        </div>
        <p class="recipe-instructions">${esc(r.instructions)}</p>
      </div>
    `).join('');

    return `
      <div class="food-item" data-item-index="${idx}">
        <div class="food-item-info">
          <div class="food-item-names">
            <span class="food-name-cn">${esc(item.nameCn)}</span>
            <span class="food-name-en">${esc(item.nameEn)}</span>
          </div>
          <div class="food-item-tags">
            <span class="type-tag type-${item.type === 'dish' ? 'dish' : 'ingredient'}">${item.type === 'dish' ? esc(L.typeDish) : esc(L.typeIngredient)}</span>
            <span class="calorie-badge">${item.calories} kcal</span>
            <span class="quantity-badge">${esc(item.quantity)}</span>
          </div>
        </div>
        <div class="recipes-section">
          <button class="btn-toggle-recipes" data-entry-id="${esc(entry.id)}" data-item-index="${idx}">
            ${esc(L.suggestedRecipes)} (${(item.recipes || []).length})
            <span class="toggle-arrow">▸</span>
          </button>
          <div class="recipes-list" style="display:none;">
            ${recipesHtml}
          </div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="food-card" data-id="${esc(entry.id)}">
      <div class="card-display">
        <div class="card-top">
          ${entry.image ? `<img class="card-thumbnail" src="${esc(entry.image)}" alt="food">` : ''}
          <div class="card-top-actions">
            <button class="btn-fav ${entry.isFavorite ? 'favorited' : ''}" data-id="${esc(entry.id)}" title="${entry.isFavorite ? esc(L.removeFavorite) : esc(L.addFavorite)}">
              ${entry.isFavorite ? '★' : '☆'}
            </button>
          </div>
        </div>
        <div class="card-items">
          ${itemsHtml}
        </div>
        <div class="card-footer">
          <span class="card-date">${date}</span>
          <div class="card-actions">
            <button class="btn btn-sm btn-secondary btn-edit" data-id="${esc(entry.id)}" title="${esc(L.edit)}">${esc(L.edit)}</button>
            <button class="btn btn-sm btn-secondary btn-reanalyze" data-id="${esc(entry.id)}" title="${esc(L.reAnalyze)}">${esc(L.reAnalyze)}</button>
            <button class="btn btn-sm btn-danger btn-delete" data-id="${esc(entry.id)}" title="${esc(L.delete)}">${esc(L.delete)}</button>
          </div>
        </div>
      </div>
      <div class="card-edit-form" style="display:none;">
        ${createEditFormHTML(entry)}
      </div>
    </div>
  `;
}

function createEditFormHTML(entry) {
  const items = entry.items || [];
  return items.map((item, idx) => `
    <div class="edit-item" data-item-index="${idx}">
      <h4>${esc(L.foodLabel)} ${idx + 1}</h4>
      <div class="edit-field">
        <label>${esc(L.labelNameCn)}</label>
        <input type="text" name="nameCn" value="${esc(item.nameCn)}">
      </div>
      <div class="edit-field">
        <label>${esc(L.labelNameEn)}</label>
        <input type="text" name="nameEn" value="${esc(item.nameEn)}">
      </div>
      <div class="edit-field">
        <label>${esc(L.labelType)}</label>
        <select name="type">
          <option value="ingredient" ${item.type === 'ingredient' ? 'selected' : ''}>${esc(L.typeIngredient)}</option>
          <option value="dish" ${item.type === 'dish' ? 'selected' : ''}>${esc(L.typeDish)}</option>
        </select>
      </div>
      <div class="edit-field">
        <label>${esc(L.labelQuantity)}</label>
        <input type="text" name="quantity" value="${esc(item.quantity)}">
      </div>
      <div class="edit-field">
        <label>${esc(L.labelCalories)}</label>
        <input type="number" name="calories" value="${item.calories}">
      </div>
    </div>
  `).join('') + `
    <div class="edit-actions">
      <button class="btn btn-primary btn-sm btn-save" data-id="${esc(entry.id)}">${esc(L.save)}</button>
      <button class="btn btn-secondary btn-sm btn-cancel" data-id="${esc(entry.id)}">${esc(L.cancel)}</button>
    </div>
  `;
}

function bindCardEvents() {
  foodGrid.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => deleteEntry(btn.dataset.id));
  });

  foodGrid.querySelectorAll('.btn-fav').forEach(btn => {
    btn.addEventListener('click', () => toggleFavorite(btn.dataset.id));
  });

  foodGrid.querySelectorAll('.btn-edit').forEach(btn => {
    btn.addEventListener('click', () => enterEditMode(btn.dataset.id));
  });

  foodGrid.querySelectorAll('.btn-reanalyze').forEach(btn => {
    btn.addEventListener('click', () => reAnalyze(btn.dataset.id, btn));
  });

  foodGrid.querySelectorAll('.btn-toggle-recipes').forEach(btn => {
    btn.addEventListener('click', () => {
      const recipesList = btn.nextElementSibling;
      const arrow = btn.querySelector('.toggle-arrow');
      const isHidden = recipesList.style.display === 'none';
      recipesList.style.display = isHidden ? 'block' : 'none';
      arrow.textContent = isHidden ? '▾' : '▸';
    });
  });
}

// === Card Actions ===

async function deleteEntry(id) {
  if (!confirm(L.confirmDelete)) return;
  const { foods = [] } = await chrome.storage.local.get('foods');
  const filtered = foods.filter(f => f.id !== id);
  await chrome.storage.local.set({ foods: filtered });
  loadFoods();
}

async function toggleFavorite(id) {
  const { foods = [] } = await chrome.storage.local.get('foods');
  const entry = foods.find(f => f.id === id);
  if (!entry) return;
  entry.isFavorite = !entry.isFavorite;
  await chrome.storage.local.set({ foods });
  loadFoods();
}

function enterEditMode(id) {
  const card = foodGrid.querySelector(`.food-card[data-id="${id}"]`);
  if (!card) return;

  card.querySelector('.card-display').style.display = 'none';
  card.querySelector('.card-edit-form').style.display = 'block';

  card.querySelector('.btn-save').addEventListener('click', () => saveEdit(id, card));
  card.querySelector('.btn-cancel').addEventListener('click', () => {
    card.querySelector('.card-display').style.display = 'block';
    card.querySelector('.card-edit-form').style.display = 'none';
  });
}

async function saveEdit(id, card) {
  const { foods = [] } = await chrome.storage.local.get('foods');
  const entry = foods.find(f => f.id === id);
  if (!entry) return;

  const editItems = card.querySelectorAll('.edit-item');
  editItems.forEach((editItem, idx) => {
    if (!entry.items[idx]) return;
    entry.items[idx].nameCn = editItem.querySelector('[name="nameCn"]').value.trim();
    entry.items[idx].nameEn = editItem.querySelector('[name="nameEn"]').value.trim();
    entry.items[idx].type = editItem.querySelector('[name="type"]').value;
    entry.items[idx].quantity = editItem.querySelector('[name="quantity"]').value.trim();
    entry.items[idx].calories = parseInt(editItem.querySelector('[name="calories"]').value) || 0;
  });

  await chrome.storage.local.set({ foods });
  loadFoods();
}

async function reAnalyze(id, btn) {
  btn.textContent = L.reAnalyzing;
  btn.disabled = true;

  try {
    const result = await chrome.runtime.sendMessage({ action: 're-analyze', id });
    if (result.error) {
      alert(L.reAnalyzeFailed + result.error);
    } else {
      loadFoods();
    }
  } catch (err) {
    alert(L.reAnalyzeFailed + err.message);
  } finally {
    btn.textContent = L.reAnalyze;
    btn.disabled = false;
  }
}

// === Helpers ===

function esc(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
