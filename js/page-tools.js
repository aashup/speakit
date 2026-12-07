// Content script: on-page tools driven from the popup (top frame only; the
// popup sends these messages with frameId 0).
//   kruti_widget   - toggle the floating Unicode -> Kruti Dev converter
//   unlock_copy    - undo a page's copy / paste / right-click / selection blocks
//   form_scan      - list the current page's form fields and values
//   form_fill      - write a saved profile back into the page's fields
// Depends on js/kruti.js (global KRUTI), listed before this file in manifest.json.

(function () {
    var SKIP_TYPES = ['hidden', 'submit', 'button', 'reset', 'image', 'file', 'password'];

    // ---------- Form profiles ----------

    // Every scannable field paired with a key that is stable for the same page:
    // name, else id, else its position among all form elements.
    // Radio groups collapse to one field; same-name checkboxes get "name=value".
    function collectFields() {
        var all = Array.prototype.slice.call(document.querySelectorAll('input, select, textarea'));
        var nameCount = {};
        all.forEach(function (el) {
            if (el.type === 'checkbox' && el.name) {
                nameCount[el.name] = (nameCount[el.name] || 0) + 1;
            }
        });

        var fields = [];
        var radioGroups = {};
        all.forEach(function (el, index) {
            if (SKIP_TYPES.indexOf(el.type) !== -1 || el.disabled) {
                return;
            }
            var base = el.name || el.id || 'field_' + index;
            if (el.type === 'radio') {
                if (!radioGroups[base]) {
                    radioGroups[base] = {key: base, kind: 'radio', elements: [], label: groupLabel(el, base)};
                    fields.push(radioGroups[base]);
                }
                radioGroups[base].elements.push(el);
            } else if (el.type === 'checkbox') {
                var key = el.name && nameCount[el.name] > 1 ? el.name + '=' + el.value : base;
                fields.push({key: key, kind: 'checkbox', elements: [el], label: labelFor(el, key)});
            } else if (el.tagName === 'SELECT' && el.multiple) {
                fields.push({key: base, kind: 'multi', elements: [el], label: labelFor(el, base)});
            } else {
                fields.push({key: base, kind: 'text', elements: [el], label: labelFor(el, base)});
            }
        });
        return fields;
    }

    function labelFor(el, fallback) {
        var text = el.getAttribute('aria-label') ||
            (el.labels && el.labels[0] && el.labels[0].innerText) ||
            el.getAttribute('placeholder') ||
            fallback;
        return text.trim().replace(/\s+/g, ' ').substring(0, 40);
    }

    function groupLabel(radio, fallback) {
        var fieldset = radio.closest('fieldset');
        var legend = fieldset && fieldset.querySelector('legend');
        return legend ? legend.innerText.trim().substring(0, 40) : fallback;
    }

    function readValue(field) {
        var el = field.elements[0];
        switch (field.kind) {
            case 'radio':
                var checked = field.elements.filter(function (r) { return r.checked; })[0];
                return checked ? checked.value : '';
            case 'checkbox':
                return el.checked;
            case 'multi':
                return Array.prototype.filter.call(el.options, function (o) { return o.selected; })
                    .map(function (o) { return o.value; });
            default:
                return el.value;
        }
    }

    // Use the native setter so frameworks that track .value (React) see the change.
    function setNativeValue(el, value) {
        var proto = Object.getPrototypeOf(el);
        var desc = Object.getOwnPropertyDescriptor(proto, 'value');
        if (desc && desc.set) {
            desc.set.call(el, value);
        } else {
            el.value = value;
        }
    }

    function fire(el) {
        el.dispatchEvent(new Event('input', {bubbles: true}));
        el.dispatchEvent(new Event('change', {bubbles: true}));
    }

    function writeValue(field, value) {
        var el = field.elements[0];
        switch (field.kind) {
            case 'radio':
                field.elements.forEach(function (r) {
                    if (r.value === value && !r.checked) {
                        r.checked = true;
                        fire(r);
                    }
                });
                break;
            case 'checkbox':
                if (el.checked !== Boolean(value)) {
                    el.checked = Boolean(value);
                    fire(el);
                }
                break;
            case 'multi':
                var wanted = Array.isArray(value) ? value : [value];
                Array.prototype.forEach.call(el.options, function (o) {
                    o.selected = wanted.indexOf(o.value) !== -1;
                });
                fire(el);
                break;
            default:
                setNativeValue(el, value == null ? '' : String(value));
                fire(el);
        }
    }

    function scanForm() {
        return collectFields().map(function (f) {
            return {key: f.key, label: f.label, kind: f.kind, value: readValue(f)};
        });
    }

    function fillForm(data) {
        var count = 0;
        collectFields().forEach(function (f) {
            if (Object.prototype.hasOwnProperty.call(data, f.key)) {
                writeValue(f, data[f.key]);
                count++;
            }
        });
        return count;
    }

    // ---------- Copy / paste unlock ----------

    var unlocked = false;

    function unlockCopy() {
        if (unlocked) {
            return;
        }
        unlocked = true;
        // Capture on window runs before any page handler on document or elements;
        // stopping propagation there keeps the page from cancelling these events.
        ['copy', 'cut', 'paste', 'contextmenu', 'selectstart', 'dragstart'].forEach(function (type) {
            window.addEventListener(type, function (e) { e.stopImmediatePropagation(); }, true);
            document['on' + type] = null;
            if (document.body) {
                document.body['on' + type] = null;
                document.body.removeAttribute('on' + type);
            }
        });
        var style = document.createElement('style');
        style.textContent = '*, *::before, *::after { user-select: text !important; -webkit-user-select: text !important; }';
        (document.head || document.documentElement).appendChild(style);
    }

    // ---------- Kruti Dev widget ----------

    var HOST_ID = 'speakit-kruti-widget';

    var WIDGET_HTML =
        '<style>' +
        ':host { all: initial; }' +
        '* { box-sizing: border-box; font-family: system-ui, sans-serif; }' +
        '.toggle { position: fixed; top: 15px; right: 15px; z-index: 2147483647; background: #007bff; color: #fff;' +
        '  border: 0; padding: 8px 12px; font-size: 12px; font-weight: 600; border-radius: 4px; cursor: pointer;' +
        '  box-shadow: 0 2px 6px rgba(0,0,0,.3); }' +
        '.toggle:hover { background: #0056b3; }' +
        '.panel { position: fixed; top: 55px; right: 15px; z-index: 2147483647; width: 320px; background: #fff;' +
        '  color: #222; border: 1px solid #ccc; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,.2);' +
        '  padding: 12px; font-size: 13px; }' +
        '.panel[hidden] { display: none; }' +
        '.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;' +
        '  padding-bottom: 6px; border-bottom: 1px solid #eee; }' +
        'h4 { margin: 0; font-size: 14px; }' +
        '.head button { border: 0; border-radius: 3px; padding: 3px 7px; font-size: 11px; cursor: pointer;' +
        '  margin-left: 4px; background: #e9ecef; }' +
        '.head .close { background: #dc3545; color: #fff; }' +
        'label { display: block; font-weight: 600; margin: 8px 0 3px; font-size: 11px; color: #555; }' +
        'textarea { width: 100%; height: 72px; padding: 6px; border: 1px solid #ccc; border-radius: 4px;' +
        '  font-size: 13px; resize: vertical; color: #222; background: #fff; }' +
        '.out { position: relative; }' +
        '.copy { position: absolute; bottom: 8px; right: 8px; background: #f8f9fa; border: 1px solid #ccc;' +
        '  border-radius: 3px; padding: 2px 6px; cursor: pointer; font-size: 11px; }' +
        '</style>' +
        '<button class="toggle" title="Show / hide the converter">🔤 Kruti Converter</button>' +
        '<div class="panel">' +
        '  <div class="head"><h4>Unicode → Kruti Dev</h4>' +
        '    <span><button class="hide">Hide</button><button class="close" title="Remove from page">✕</button></span></div>' +
        '  <label for="in">Input (Unicode / Mangal)</label>' +
        '  <textarea id="in" placeholder="Type or paste Hindi text..."></textarea>' +
        '  <label for="out">Output (Kruti Dev)</label>' +
        '  <div class="out"><textarea id="out" readonly placeholder="Converted text appears here..."></textarea>' +
        '  <button class="copy" title="Copy to clipboard">📋 Copy</button></div>' +
        '</div>';

    function toggleKrutiWidget() {
        var host = document.getElementById(HOST_ID);
        if (host) {
            var existing = host.shadowRoot.querySelector('.panel');
            existing.hidden = !existing.hidden;
            return;
        }

        host = document.createElement('div');
        host.id = HOST_ID;
        // Shadow DOM keeps page CSS out of the widget and widget CSS out of the page.
        var root = host.attachShadow({mode: 'open'});
        root.innerHTML = WIDGET_HTML;
        document.documentElement.appendChild(host);

        var panel = root.querySelector('.panel');
        var input = root.getElementById('in');
        var output = root.getElementById('out');
        var copyBtn = root.querySelector('.copy');

        root.querySelector('.toggle').addEventListener('click', function () { panel.hidden = !panel.hidden; });
        root.querySelector('.hide').addEventListener('click', function () { panel.hidden = true; });
        root.querySelector('.close').addEventListener('click', function () { host.remove(); });
        input.addEventListener('input', function () { output.value = KRUTI.convert(input.value); });
        copyBtn.addEventListener('click', function () {
            if (!output.value) {
                return;
            }
            copyText(output).then(function () {
                copyBtn.textContent = '✅ Copied!';
                setTimeout(function () { copyBtn.textContent = '📋 Copy'; }, 1500);
            });
        });
        input.focus();
    }

    // navigator.clipboard needs a secure context; fall back to execCommand on http pages.
    function copyText(textarea) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(textarea.value).catch(function () { return legacyCopy(textarea); });
        }
        return Promise.resolve(legacyCopy(textarea));
    }

    function legacyCopy(textarea) {
        textarea.select();
        document.execCommand('copy');
        textarea.setSelectionRange(0, 0);
    }

    // ---------- Messages from the popup ----------

    chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
        switch (msg.action) {
            case 'kruti_widget':
                toggleKrutiWidget();
                sendResponse({ok: true});
                break;
            case 'unlock_copy':
                unlockCopy();
                sendResponse({ok: true});
                break;
            case 'form_scan':
                sendResponse({ok: true, fields: scanForm()});
                break;
            case 'form_fill':
                sendResponse({ok: true, count: fillForm(msg.data || {})});
                break;
        }
        // speak / stop are handled by js/content.js
    });
})();
