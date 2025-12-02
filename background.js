// Tracks tab activity and stores in chrome.storage.local
chrome.tabs.onCreated.addListener(tab => {
  logActivity('Tab Created', tab);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    logActivity('Tab Updated', tab);
  }
});

chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  logActivity('Tab Closed', { tabId });
});

chrome.tabs.onActivated.addListener(activeInfo => {
  chrome.tabs.get(activeInfo.tabId, tab => {
    logActivity('Tab Activated', tab);
  });
});

function logActivity(type, tab) {
  const activity = {
    type,
    url: tab.url || '',
    title: tab.title || '',
    tabId: tab.id || tab.tabId || '',
    time: new Date().toISOString()
  };
  chrome.storage.local.get(['activityLog'], result => {
    const log = result.activityLog || [];
    log.push(activity);
    chrome.storage.local.set({ activityLog: log });
    checkDistractingSites(log);
  });
}

// List of distracting domains
const DISTRACTING_DOMAINS = ['facebook.com', 'instagram.com', 'twitter.com', 'youtube.com', 'reddit.com'];

function getDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

function checkDistractingSites(log) {
  // Calculate time spent on each distracting site today
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const domainTimes = {};
  let prev = null;
  log.forEach(item => {
    if (item.time.slice(0, 10) === today) {
      const domain = getDomain(item.url);
      if (DISTRACTING_DOMAINS.includes(domain)) {
        if (prev && prev.tabId === item.tabId) {
          const diff = (new Date(item.time) - new Date(prev.time)) / 1000;
          domainTimes[domain] = (domainTimes[domain] || 0) + diff;
        }
        prev = item;
      }
    }
  });
  Object.entries(domainTimes).forEach(([domain, seconds]) => {
    if (seconds > 1800) { // 30 minutes
      chrome.notifications?.create({
        type: 'basic',
        iconUrl: 'icon128.png',
        title: 'Time Alert',
        message: `You have spent over 30 minutes on ${domain} today.`
      });
    }
  });
}
