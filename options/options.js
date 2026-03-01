const paletteListEl = document.getElementById('paletteList');
const emptyStateEl = document.getElementById('emptyState');
const paletteCountEl = document.getElementById('paletteCount');
const btnDeleteAll = document.getElementById('btnDeleteAll');
const toastEl = document.getElementById('toast');
let toastTimeout = null;

function showToast(message) {
  if (toastTimeout) clearTimeout(toastTimeout);
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
    toastTimeout = null;
  }, 2200);
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function shortenUrl(url) {
  if (!url) return '(sans URL)';
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '') + (u.pathname !== '/' ? u.pathname.slice(0, 30) + (u.pathname.length > 30 ? '…' : '') : '');
  } catch {
    return url.slice(0, 50) + (url.length > 50 ? '…' : '');
  }
}

function copyOneHex(hex) {
  if (!hex) return;
  navigator.clipboard.writeText(hex).then(() => {
    showToast(hex + ' copied');
  }).catch(() => {
    showToast('Copy failed');
  });
}

function renderPalettes(palettes) {
  paletteListEl.innerHTML = '';
  const count = palettes?.length ?? 0;
  paletteCountEl.textContent = count;

  if (count === 0) {
    emptyStateEl.classList.remove('hidden');
    btnDeleteAll.classList.add('hidden');
    return;
  }

  emptyStateEl.classList.add('hidden');
  btnDeleteAll.classList.remove('hidden');

  const list = palettes.slice().reverse();
  list.forEach((entry, displayIndex) => {
    const storageIndex = palettes.length - 1 - displayIndex;
    const card = document.createElement('article');
    card.className = 'palette-card';

    const header = document.createElement('div');
    header.className = 'palette-card-header';
    const urlBlock = document.createElement('div');
    urlBlock.className = 'palette-card-url';
    const link = document.createElement('a');
    link.href = entry.url || '#';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = shortenUrl(entry.url);
    link.title = entry.url || '';
    urlBlock.appendChild(link);
    const dateSpan = document.createElement('span');
    dateSpan.className = 'palette-card-date';
    dateSpan.textContent = formatDate(entry.date);
    header.append(urlBlock, dateSpan);

    const meta = document.createElement('div');
    meta.className = 'palette-card-meta';
    const colorCount = (entry.colors || []).length;
    meta.textContent = colorCount + ' couleur' + (colorCount > 1 ? 's' : '');

    const colorStack = document.createElement('div');
    colorStack.className = 'color-stack';
    (entry.colors || []).forEach(({ hex }) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'color-row';
      row.setAttribute('data-hex', hex);
      const swatch = document.createElement('span');
      swatch.className = 'color-row-swatch';
      swatch.style.backgroundColor = hex;
      const code = document.createElement('span');
      code.className = 'color-row-hex';
      code.textContent = hex;
      const copyHint = document.createElement('span');
      copyHint.className = 'color-row-copy-hint';
      copyHint.textContent = 'Copy';
      copyHint.setAttribute('aria-hidden', 'true');
      row.append(swatch, code, copyHint);
      row.addEventListener('click', () => copyOneHex(hex));
      colorStack.appendChild(row);
    });

    const actions = document.createElement('div');
    actions.className = 'palette-card-actions';
    const btnCopyAll = document.createElement('button');
    btnCopyAll.type = 'button';
    btnCopyAll.className = 'btn btn-secondary btn-sm';
    btnCopyAll.textContent = 'Copy entire palette';
    btnCopyAll.addEventListener('click', () => copyPaletteHex(entry.colors));
    const btnDelete = document.createElement('button');
    btnDelete.type = 'button';
    btnDelete.className = 'btn btn-danger btn-sm';
    btnDelete.textContent = 'Delete this palette';
    btnDelete.addEventListener('click', (e) => {
      e.preventDefault();
      deletePalette(Number(storageIndex));
    });
    actions.append(btnCopyAll, btnDelete);

    card.append(header, meta, colorStack, actions);
    paletteListEl.appendChild(card);
  });
}

function copyPaletteHex(colors) {
  if (!colors?.length) return;
  const line = colors.map(c => c.hex).join(' ');
  navigator.clipboard.writeText(line).then(() => {
    showToast('Palette copied');
  }).catch(() => {
    showToast('Copy failed');
  });
}

function loadPalettes() {
  chrome.runtime.sendMessage({ type: GET_PALETTES }, (response) => {
    if (chrome.runtime.lastError) {
      renderPalettes([]);
      return;
    }
    renderPalettes(response?.palettes ?? []);
  });
}

function deletePalette(storageIndex) {
  const idx = Number(storageIndex);
  if (Number.isNaN(idx) || idx < 0) return;
  chrome.runtime.sendMessage({ type: DELETE_PALETTE, storageIndex: idx }, (response) => {
    if (chrome.runtime.lastError) {
      showToast('Error deleting');
      return;
    }
    if (response?.ok) {
      loadPalettes();
      showToast('Palette deleted');
    } else {
      showToast(response?.error || 'Error');
    }
  });
}

function deleteAllPalettes() {
  if (!confirm('Delete all saved palettes? This cannot be undone.')) return;
  chrome.runtime.sendMessage({ type: DELETE_ALL_PALETTES }, (response) => {
    if (chrome.runtime.lastError) {
      showToast('Error');
      return;
    }
    if (response?.ok) {
      loadPalettes();
      showToast('All palettes have been deleted');
    }
  });
}

btnDeleteAll.addEventListener('click', deleteAllPalettes);

document.addEventListener('DOMContentLoaded', loadPalettes);
