// Popup script for dashboard.html: load, save and reset the voice settings.

$(function () {
    var DEFAULT_SETTINGS = {pitch: '1', rate: '1', volume: '1'};

    function showSettings(settings) {
        $('#pitch').val(String(settings.pitch));
        $('#rate').val(String(settings.rate));
        $('#volume').val(String(settings.volume));
    }

    chrome.storage.sync.get('settings', function (s) {
        showSettings(Object.assign({}, DEFAULT_SETTINGS, s && s.settings));
    });

    $('#save').on('click', function () {
        chrome.storage.sync.set({
            settings: {
                pitch: $('#pitch').val(),
                rate: $('#rate').val(),
                volume: $('#volume').val()
            }
        }, function () {
            $('#status').attr('class', 'text-muted').text('Voice settings saved.');
        });
    });

    // Resets the form only; click Save to persist the defaults.
    $('#default').on('click', function () {
        showSettings(DEFAULT_SETTINGS);
    });
});
