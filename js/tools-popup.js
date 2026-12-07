// Popup script for the Hindi tools and form profiles in dashboard.html.
// Talks to js/page-tools.js in the active tab's top frame.
// Profiles live in chrome.storage.local under "formProfiles": {name: {fieldKey: value}}.

(function () {
    var scanned = [];

    function $(id) {
        return document.getElementById(id);
    }

    function showStatus(text, isError) {
        var el = $('status');
        el.textContent = text;
        el.className = isError ? 'text-danger' : 'text-muted';
    }

    // Send to the top frame of the active tab; callback(null) if the page has no
    // content script (chrome:// pages, Web Store, tabs opened before install).
    function sendToPage(message, callback) {
        chrome.tabs.query({active: true, currentWindow: true}, function (tabs) {
            var tab = tabs && tabs[0];
            if (!tab) {
                return callback(null);
            }
            chrome.tabs.sendMessage(tab.id, message, {frameId: 0}, function (response) {
                if (chrome.runtime.lastError || !response) {
                    showStatus('This page can\'t be used. Reload it, or try a normal http/https page.', true);
                    return callback(null);
                }
                callback(response);
            });
        });
    }

    function getProfiles(callback) {
        chrome.storage.local.get('formProfiles', function (data) {
            callback(data.formProfiles || {});
        });
    }

    function setProfiles(profiles, callback) {
        chrome.storage.local.set({formProfiles: profiles}, callback);
    }

    // ---------- Hindi tools ----------

    $('krutiBtn').addEventListener('click', function () {
        sendToPage({action: 'kruti_widget'}, function (res) {
            if (res) {
                window.close();
            }
        });
    });

    $('unlockBtn').addEventListener('click', function () {
        sendToPage({action: 'unlock_copy'}, function (res) {
            if (res) {
                showStatus('Copy & paste unlocked on this page.');
            }
        });
    });

    // ---------- Form profiles ----------

    function describe(field) {
        if (field.kind === 'checkbox') {
            return field.value ? '☑' : '☐';
        }
        var v = Array.isArray(field.value) ? field.value.join(', ') : String(field.value);
        return v.length > 20 ? v.substring(0, 20) + '…' : v;
    }

    $('scanBtn').addEventListener('click', function () {
        sendToPage({action: 'form_scan'}, function (res) {
            if (!res) {
                return;
            }
            scanned = res.fields;
            var list = $('fieldList');
            list.textContent = '';
            if (!scanned.length) {
                showStatus('No form fields found on this page.', true);
                return;
            }
            scanned.forEach(function (field, i) {
                var label = document.createElement('label');
                var box = document.createElement('input');
                box.type = 'checkbox';
                box.checked = true;
                box.dataset.index = i;
                var text = document.createElement('span');
                text.textContent = field.label + ' — ' + describe(field);
                text.title = field.key;
                label.appendChild(box);
                label.appendChild(text);
                list.appendChild(label);
            });
            $('fieldPicker').style.display = 'block';
            $('saveProfileBtn').style.display = 'block';
            showStatus(scanned.length + ' fields found. Untick any you don\'t want, then save. Passwords are never saved.');
        });
    });

    $('saveProfileBtn').addEventListener('click', function () {
        var name = $('profileName').value.trim();
        if (!name) {
            showStatus('Enter a profile name first.', true);
            $('profileName').focus();
            return;
        }
        var data = {};
        $('fieldList').querySelectorAll('input:checked').forEach(function (box) {
            var field = scanned[Number(box.dataset.index)];
            data[field.key] = field.value;
        });
        getProfiles(function (profiles) {
            var replacing = Object.prototype.hasOwnProperty.call(profiles, name);
            if (replacing && !confirm('Replace the existing profile "' + name + '"?')) {
                return;
            }
            profiles[name] = data;
            setProfiles(profiles, function () {
                $('profileName').value = '';
                $('fieldPicker').style.display = 'none';
                $('saveProfileBtn').style.display = 'none';
                renderProfiles();
                showStatus('Profile "' + name + '" saved (' + Object.keys(data).length + ' fields).');
            });
        });
    });

    function fillProfile(name) {
        getProfiles(function (profiles) {
            sendToPage({action: 'form_fill', data: profiles[name] || {}}, function (res) {
                if (res) {
                    showStatus('Filled ' + res.count + ' field(s) from "' + name + '".', res.count === 0);
                }
            });
        });
    }

    function deleteProfile(name) {
        if (!confirm('Delete profile "' + name + '"?')) {
            return;
        }
        getProfiles(function (profiles) {
            delete profiles[name];
            setProfiles(profiles, renderProfiles);
        });
    }

    function renderProfiles() {
        getProfiles(function (profiles) {
            var container = $('profileList');
            var names = Object.keys(profiles).sort();
            container.textContent = '';
            if (!names.length) {
                var empty = document.createElement('span');
                empty.className = 'empty';
                empty.textContent = 'No profiles saved yet.';
                container.appendChild(empty);
                return;
            }
            names.forEach(function (name) {
                var row = document.createElement('div');
                row.className = 'profile';

                var label = document.createElement('span');
                label.className = 'profile-name';
                label.textContent = name;
                label.title = name;

                var actions = document.createElement('span');
                var fill = document.createElement('button');
                fill.className = 'btn btn-sm btn-success py-0 mr-1';
                fill.textContent = 'Fill';
                fill.addEventListener('click', function () { fillProfile(name); });
                var del = document.createElement('button');
                del.className = 'btn btn-sm btn-danger py-0';
                del.textContent = 'Del';
                del.addEventListener('click', function () { deleteProfile(name); });

                actions.appendChild(fill);
                actions.appendChild(del);
                row.appendChild(label);
                row.appendChild(actions);
                container.appendChild(row);
            });
        });
    }

    renderProfiles();
})();
