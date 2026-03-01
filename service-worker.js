importScripts('shared/constants.js');

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const type = message?.type;

  if (type === GET_PALETTES) {
    chrome.storage.local.get([PALETTES_KEY], (result) => {
      const palettes = Array.isArray(result[PALETTES_KEY]) ? result[PALETTES_KEY] : [];
      sendResponse({ palettes });
    });
    return true; 
  }

  if (type === SAVE_PALETTE) {
    const { url, date, colors } = message;
    if (!url || !Array.isArray(colors)) {
      sendResponse({ error: 'url et colors requis' });
      return false;
    }
    chrome.storage.local.get([PALETTES_KEY], (result) => {
      const palettes = Array.isArray(result[PALETTES_KEY]) ? result[PALETTES_KEY] : [];
      palettes.push({ url, date: date ?? Date.now(), colors });
      const trimmed = palettes.slice(-PALETTES_MAX);
      chrome.storage.local.set({ [PALETTES_KEY]: trimmed }, () => {
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (type === DELETE_PALETTE) {
    const { storageIndex } = message;
    if (typeof storageIndex !== 'number' || storageIndex < 0) {
      sendResponse({ error: 'storageIndex invalide' });
      return false;
    }
    chrome.storage.local.get([PALETTES_KEY], (result) => {
      const palettes = Array.isArray(result[PALETTES_KEY]) ? result[PALETTES_KEY] : [];
      if (storageIndex >= palettes.length) {
        sendResponse({ error: 'index hors limites' });
        return;
      }
      palettes.splice(storageIndex, 1);
      chrome.storage.local.set({ [PALETTES_KEY]: palettes }, () => {
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (type === DELETE_ALL_PALETTES) {
    chrome.storage.local.set({ [PALETTES_KEY]: [] }, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  sendResponse({ error: 'type inconnu' });
  return false;
});
