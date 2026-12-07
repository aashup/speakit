// Service worker (Manifest V3). Routes context-menu clicks and keyboard
// commands to the content script of the active tab, which does the speaking.

var MENU_ID = 'text-to-voice';

chrome.runtime.onInstalled.addListener(function () {
    chrome.contextMenus.create({
        id: MENU_ID,
        title: 'Text to voice',
        contexts: ['selection']
    });
});

function sendToTab(tabId, message) {
    if (typeof tabId !== 'number') {
        return;
    }
    chrome.tabs.sendMessage(tabId, message, function () {
        // Pages without the content script (chrome://, Web Store, ...) reject
        // the message; read lastError so Chrome does not log it as unchecked.
        void chrome.runtime.lastError;
    });
}

function sendToActiveTab(message) {
    chrome.tabs.query({active: true, currentWindow: true}, function (tabs) {
        if (tabs && tabs[0]) {
            sendToTab(tabs[0].id, message);
        }
    });
}

chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (info.menuItemId === MENU_ID && tab) {
        sendToTab(tab.id, {action: 'speak'});
    }
});

chrome.commands.onCommand.addListener(function (command) {
    if (command === 'start-ttl') {
        sendToActiveTab({action: 'speak'});
    } else if (command === 'stop-ttl') {
        sendToActiveTab({action: 'stop'});
    }
});
