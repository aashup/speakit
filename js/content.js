// Content script (runs in every frame). Speaks the current selection with
// the Web Speech API using the settings saved from the popup.

var DEFAULT_SETTINGS = {pitch: 1, rate: 1, volume: 1};

chrome.runtime.onMessage.addListener(function (msg) {
    if (msg.action === 'speak') {
        var text = window.getSelection().toString().trim();
        if (!text) {
            return; // the selection lives in another frame
        }
        chrome.storage.sync.get('settings', function (s) {
            var settings = Object.assign({}, DEFAULT_SETTINGS, s && s.settings);
            var utterance = new SpeechSynthesisUtterance(text);
            utterance.pitch = Number(settings.pitch);
            utterance.rate = Number(settings.rate);
            utterance.volume = Number(settings.volume);
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
        });
    } else if (msg.action === 'stop') {
        window.speechSynthesis.cancel();
    }
});
