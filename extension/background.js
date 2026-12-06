/* global chrome */
/* Clicking the toolbar icon on an Instagram tab starts the collector. */
chrome.action.onClicked.addListener((tab) => {
  if (!tab || !tab.id) return;
  chrome.tabs.sendMessage(tab.id, { type: "ec-collect" }).catch(() => {
    chrome.tabs.create({ url: "https://www.instagram.com/" });
  });
});
