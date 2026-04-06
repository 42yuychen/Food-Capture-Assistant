(() => {
  // If previously loaded, check if extension context is still valid
  // (handles extension reload — old context becomes invalidated)
  if (window.__foodCaptureLoaded) {
    try {
      chrome.runtime.getURL('');
      return; // Still valid, skip re-init
    } catch (e) {
      // Extension was reloaded, need to re-initialize
    }
  }
  window.__foodCaptureLoaded = true;

  let overlay = null;
  let selectionBox = null;
  let startX = 0;
  let startY = 0;
  let isSelecting = false;
  let locale = 'zh-TW';
  let L = LOCALES['zh-TW'];

  // Load language preference
  getCurrentLocale().then(lang => {
    locale = lang;
    L = LOCALES[lang] || LOCALES['zh-TW'];
  });

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === 'activate-capture') {
      activateCapture();
      sendResponse({ ok: true });
    } else if (msg.action === 'show-result') {
      showResult(msg.data, msg.position);
      sendResponse({ ok: true });
    } else if (msg.action === 'show-loading') {
      showLoading(msg.position);
      sendResponse({ ok: true });
    } else if (msg.action === 'show-error') {
      showError(msg.error, msg.position);
      sendResponse({ ok: true });
    }
  });

  function activateCapture() {
    if (overlay) return;

    overlay = document.createElement('div');
    overlay.id = 'food-overlay';
    document.body.appendChild(overlay);

    overlay.addEventListener('mousedown', onMouseDown);
    overlay.addEventListener('mousemove', onMouseMove);
    overlay.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keydown', onKeyDown);
  }

  function deactivateCapture() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
    if (selectionBox) {
      selectionBox.remove();
      selectionBox = null;
    }
    document.removeEventListener('keydown', onKeyDown);
    isSelecting = false;
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      deactivateCapture();
    }
  }

  function onMouseDown(e) {
    isSelecting = true;
    startX = e.clientX;
    startY = e.clientY;

    selectionBox = document.createElement('div');
    selectionBox.id = 'food-selection';
    selectionBox.style.left = startX + 'px';
    selectionBox.style.top = startY + 'px';
    selectionBox.style.width = '0px';
    selectionBox.style.height = '0px';
    document.body.appendChild(selectionBox);
  }

  function onMouseMove(e) {
    if (!isSelecting || !selectionBox) return;

    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);

    selectionBox.style.left = x + 'px';
    selectionBox.style.top = y + 'px';
    selectionBox.style.width = w + 'px';
    selectionBox.style.height = h + 'px';
  }

  function onMouseUp(e) {
    if (!isSelecting) return;
    isSelecting = false;

    const rect = {
      x: Math.min(e.clientX, startX),
      y: Math.min(e.clientY, startY),
      width: Math.abs(e.clientX - startX),
      height: Math.abs(e.clientY - startY)
    };

    deactivateCapture();

    if (rect.width < 10 || rect.height < 10) return;

    const dpr = window.devicePixelRatio || 1;
    const captureRect = {
      x: Math.round(rect.x * dpr),
      y: Math.round(rect.y * dpr),
      width: Math.round(rect.width * dpr),
      height: Math.round(rect.height * dpr)
    };

    const tooltipPosition = {
      x: rect.x,
      y: rect.y + rect.height + 8
    };

    setTimeout(() => {
      chrome.runtime.sendMessage({
        action: 'capture-and-analyze',
        rect: captureRect,
        tooltipPosition: tooltipPosition
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.error('[Food Capture] sendMessage error:', chrome.runtime.lastError.message);
        }
      });
    }, 150);
  }

  function removeExistingTooltip() {
    const existing = document.getElementById('food-result-tooltip');
    if (existing) existing.remove();
  }

  function showLoading(position) {
    removeExistingTooltip();

    const tooltip = document.createElement('div');
    tooltip.id = 'food-result-tooltip';
    tooltip.style.left = position.x + 'px';
    tooltip.style.top = position.y + 'px';
    tooltip.innerHTML = `
      <button class="food-close" title="${escapeHtml(L.close)}">&times;</button>
      <div class="food-loading">
        <div class="food-spinner"></div>
        ${escapeHtml(L.analyzing)}
      </div>
    `;
    tooltip.querySelector('.food-close').addEventListener('click', () => tooltip.remove());
    document.body.appendChild(tooltip);
    clampTooltipPosition(tooltip);
  }

  function showError(error, position) {
    removeExistingTooltip();

    const tooltip = document.createElement('div');
    tooltip.id = 'food-result-tooltip';
    tooltip.style.left = position.x + 'px';
    tooltip.style.top = position.y + 'px';
    tooltip.innerHTML = `
      <button class="food-close" title="${escapeHtml(L.close)}">&times;</button>
      <div class="food-error">${escapeHtml(error)}</div>
    `;
    tooltip.querySelector('.food-close').addEventListener('click', () => tooltip.remove());
    document.body.appendChild(tooltip);
    clampTooltipPosition(tooltip);

    setTimeout(() => tooltip.remove(), 5000);
  }

  function showResult(data, position) {
    removeExistingTooltip();

    const items = data.items || [];
    let itemsHtml = '';

    if (items.length === 0) {
      itemsHtml = `<div class="food-no-items">${escapeHtml(L.noFoodDetected)}</div>`;
    } else {
      const displayItems = items.slice(0, 3);
      itemsHtml = displayItems.map(item => `
        <div class="food-item-row">
          <span class="food-item-name">${escapeHtml(item.nameCn)}</span>
          <span class="food-item-name-en">${escapeHtml(item.nameEn)}</span>
          <div class="food-item-meta">
            <span class="food-type-tag food-type-${item.type === 'dish' ? 'dish' : 'ingredient'}">${item.type === 'dish' ? escapeHtml(L.typeDish) : escapeHtml(L.typeIngredient)}</span>
            <span class="food-calorie-badge">~${item.calories} kcal</span>
          </div>
        </div>
      `).join('');

      if (items.length > 3) {
        itemsHtml += `<div class="food-more">+${items.length - 3} ${escapeHtml(L.more)}</div>`;
      }
    }

    const tooltip = document.createElement('div');
    tooltip.id = 'food-result-tooltip';
    tooltip.style.left = position.x + 'px';
    tooltip.style.top = position.y + 'px';
    tooltip.innerHTML = `
      <button class="food-close" title="${escapeHtml(L.close)}">&times;</button>
      <div class="food-success-header">${escapeHtml(L.addedToList)}</div>
      ${itemsHtml}
      <button class="food-view-details">${escapeHtml(L.viewDetails)}</button>
    `;
    tooltip.querySelector('.food-close').addEventListener('click', () => tooltip.remove());
    tooltip.querySelector('.food-view-details').addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'open-foodlist' });
      tooltip.remove();
    });
    document.body.appendChild(tooltip);
    clampTooltipPosition(tooltip);
  }

  function clampTooltipPosition(tooltip) {
    const rect = tooltip.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (rect.right > vw - 10) {
      tooltip.style.left = (vw - rect.width - 10) + 'px';
    }
    if (rect.bottom > vh - 10) {
      tooltip.style.top = (vh - rect.height - 10) + 'px';
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }
})();
