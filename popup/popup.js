const messageEl = document.getElementById('message');
const resultSection = document.getElementById('resultSection');
const swatchesEl = document.getElementById('swatches');
const partialNotice = document.getElementById('partialNotice');
const paletteListEl = document.getElementById('paletteList');
const btnExtract = document.getElementById('btnExtract');
const btnCopy = document.getElementById('btnCopy');
const btnSave = document.getElementById('btnSave');
const autoSaveCheckbox = document.getElementById('autoSave');
const linkManagePalettes = document.getElementById('linkManagePalettes');

let lastResult = null;

let messageTimeout = null;

function showMessage(text, type = '', autoClearMs = 0) {
  if (messageTimeout) clearTimeout(messageTimeout);
  messageEl.textContent = text;
  messageEl.className = 'message' + (type ? ' ' + type : '');
  if (autoClearMs && (type === 'success' || type === '')) {
    messageTimeout = setTimeout(() => {
      messageEl.textContent = '';
      messageEl.className = 'message';
      messageTimeout = null;
    }, autoClearMs);
  }
}

function showResult(data) {
  lastResult = data;
  resultSection.classList.remove('hidden');
  partialNotice.classList.toggle('hidden', !data.partial);

  swatchesEl.innerHTML = '';
  if (!data.colors || data.colors.length === 0) {
    swatchesEl.innerHTML = '<span class="empty-msg">No color extracted.</span>';
    return;
  }
  data.colors.forEach(({ hex, count }) => {
    const wrap = document.createElement('div');
    wrap.className = 'swatch-item';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.style.backgroundColor = hex;
    swatch.title = hex + (count != null ? ' (' + count + ')' : '');
    const label = document.createElement('span');
    label.textContent = hex + (count != null ? ' × ' + count : '');
    wrap.append(swatch, label);
    swatchesEl.appendChild(wrap);
  });
}

function hideResult() {
  resultSection.classList.add('hidden');
  lastResult = null;
}

function renderPaletteList(palettes) {
  paletteListEl.innerHTML = '';
  if (!palettes || palettes.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty-msg';
    p.textContent = 'No saved palette.';
    paletteListEl.appendChild(p);
    return;
  }
  const list = palettes.slice().reverse();
  list.forEach((entry) => {
    const card = document.createElement('div');
    card.className = 'palette-card';
    const meta = document.createElement('div');
    meta.className = 'palette-meta';
    meta.textContent = (entry.url || '').replace(/^https?:\/\
    const swatches = document.createElement('div');
    swatches.className = 'palette-swatches';
    (entry.colors || []).slice(0, 20).forEach(({ hex }) => {
      const s = document.createElement('span');
      s.className = 'swatch';
      s.style.backgroundColor = hex;
      s.title = hex;
      swatches.appendChild(s);
    });
    card.append(meta, swatches);
    paletteListEl.appendChild(card);
  });
}

function loadPalettes() {
  chrome.runtime.sendMessage({ type: GET_PALETTES }, (response) => {
    if (chrome.runtime.lastError) {
      renderPaletteList([]);
      return;
    }
    renderPaletteList(response?.palettes ?? []);
  });
}

function loadAutoSave() {
  chrome.storage.local.get([AUTO_SAVE_KEY], (result) => {
    autoSaveCheckbox.checked = result[AUTO_SAVE_KEY] === true;
  });
}

function saveAutoSave(value) {
  chrome.storage.local.set({ [AUTO_SAVE_KEY]: value });
}

function doSavePalette() {
  if (!lastResult?.colors?.length) return Promise.resolve(false);
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({
      type: SAVE_PALETTE,
      url: lastResult.url,
      date: Date.now(),
      colors: lastResult.colors
    }, (response) => {
      if (chrome.runtime.lastError) {
        resolve(false);
        return;
      }
      if (response?.ok) {
        loadPalettes();
        resolve(true);
      } else {
        resolve(false);
      }
    });
  });
}

btnExtract.addEventListener('click', async () => {
  showMessage('Extracting…');
  hideResult();
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      showMessage('No active tab.', 'error');
      return;
    }
    if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://') || tab.url?.startsWith('edge://')) {
      showMessage('This page is not accessible.', 'error');
      return;
    }
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/extractor.js']
    });
    const data = results?.[0]?.result;
    if (!data) {
      showMessage('No result (page may be protected).', 'error');
      return;
    }
    showResult(data);
    const autoSave = autoSaveCheckbox.checked;
    if (autoSave && data.colors?.length) {
      const saved = await doSavePalette();
      showMessage(saved
        ? (data.partial ? 'Partial extraction. Palette saved.' : 'Palette extracted and saved.')
        : (data.partial ? 'Partial extraction.' : 'Palette extracted.'),
      'success', 2000);
    } else {
      showMessage(data.partial ? 'Partial extraction.' : 'Palette extracted.', 'success');
    }
  } catch (e) {
    showMessage('Error: ' + (e.message || 'unable to extract'), 'error');
  }
});

btnCopy.addEventListener('click', () => {
  if (!lastResult?.colors?.length) return;
  const line = lastResult.colors.map(c => c.hex).join(' ');
  navigator.clipboard.writeText(line).then(() => {
    showMessage('Copied.', 'success', 2000);
  }).catch(() => {
    showMessage('Copy failed.', 'error');
  });
});

btnSave.addEventListener('click', () => {
  doSavePalette().then((ok) => {
    if (ok) showMessage('Palette saved.', 'success', 2000);
    else showMessage('Error saving.', 'error');
  });
});

autoSaveCheckbox.addEventListener('change', () => {
  saveAutoSave(autoSaveCheckbox.checked);
});

linkManagePalettes.addEventListener('click', (e) => {
  e.preventDefault();
  const url = chrome.runtime.getURL('options/index.html');
  chrome.tabs.create({ url });
});

document.addEventListener('DOMContentLoaded', () => {
  loadPalettes();
  loadAutoSave();
});
