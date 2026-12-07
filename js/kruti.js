// Unicode (Mangal) Hindi -> Kruti Dev 010 converter.
// Loaded as a content script (defines a global) and requirable from Node for tests.
//
// Kruti Dev is a legacy font: it draws Devanagari glyphs on plain Latin
// codepoints, so conversion is not one-to-one. Three things need care:
//   1. the short-i matra (ि) is typed BEFORE its consonant cluster ("f"),
//   2. reph (र् at the start of a cluster) is typed AFTER the cluster and its
//      vowel signs ("Z"),
//   3. conjuncts and half consonants have their own glyphs.

var KRUTI = (function () {
    var REPH = '';
    var CONS = '[क-ह]';                  // क .. ह (nukta forms are decomposed by NFC)
    var UNIT = CONS + '़?';                   // consonant + optional nukta
    var CLUSTER = '(?:' + UNIT + '्)*' + UNIT; // C्C्C...
    var SIGNS = '[ा-ौॢॣ]*[ँं]?'; // vowel signs, then ँ/ं

    var RE_REPH = new RegExp('(?<!्)र्(' + CLUSTER + SIGNS + ')', 'g');
    var RE_I = new RegExp('(' + CLUSTER + ')ि', 'g');

    // Full form, half form (null = full + "~").
    var CONSONANTS = {
        'क': ['d', 'D'], 'ख': ['[k', '['], 'ग': ['x', 'X'], 'घ': ['?k', '?'], 'ङ': ['³', null],
        'च': ['p', 'P'], 'छ': ['N', null], 'ज': ['t', 'T'], 'झ': ['>', '÷'], 'ञ': ['¥', null],
        'ट': ['V', null], 'ठ': ['B', null], 'ड': ['M', null], 'ढ': ['<', null], 'ण': ['.k', '.'],
        'त': ['r', 'R'], 'थ': ['Fk', 'F'], 'द': ['n', null], 'ध': ['/k', '/'], 'न': ['u', 'U'],
        'प': ['i', 'I'], 'फ': ['Q', '¶'], 'ब': ['c', 'C'], 'भ': ['Hk', 'H'], 'म': ['e', 'E'],
        'य': [';', '¸'], 'र': ['j', null], 'ल': ['y', 'Y'], 'ळ': ['G', null], 'व': ['o', 'O'],
        'श': ["'k", "'"], 'ष': ['"k', '"'], 'स': ['l', 'L'], 'ह': ['g', 'º']
    };

    var SPECIAL = {
        'क्ष्': '{', 'क्ष': '{k', 'त्र्': '«', 'त्र': '=', 'ज्ञ': 'K', 'श्र': 'J',
        'त्त्': 'Ù', 'त्त': 'Ùk', 'द्ध': ')', 'द्य': '|', 'द्व': '}', 'द्द': 'í',
        'ह्म': 'ã', 'ह्य': 'á', 'ह्न': 'à', 'ह्र': 'ºz',
        'ट्ट': 'ê', 'ट्ठ': 'ë', 'ड्ड': 'ì', 'ड्ढ': 'ï',
        'छ्य': 'Nî', 'ट्य': 'Vî', 'ठ्य': 'Bî', 'ड्य': 'Mî', 'ढ्य': '<î',
        'क्र': 'Ø', 'फ्र': 'Ý', 'द्र': 'æ', 'ट्र': 'Vª', 'ड्र': 'Mª', 'ढ्र': '<ª', 'छ्र': 'Nª',
        'रु': '#', 'रू': ':'
    };

    var OTHER = {
        // independent vowels
        'अ': 'v', 'आ': 'vk', 'इ': 'b', 'ई': 'bZ', 'उ': 'm', 'ऊ': 'Å', 'ऋ': '_',
        'ए': ',', 'ऐ': ',s', 'ओ': 'vks', 'औ': 'vkS', 'ऑ': 'v‚',
        // vowel signs and marks
        'ा': 'k', 'ि': 'f', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'ृ': '`', 'े': 's', 'ै': 'S',
        'ो': 'ks', 'ौ': 'kS', 'ॉ': '‚', 'ॅ': 'W', 'ं': 'a', 'ँ': '¡', 'ः': '%',
        '्': '~', '़': '+', 'ऽ': '·',
        // punctuation that Kruti Dev draws on other keys
        '।': 'A', '॥': 'AA', '‘': '^', '’': '*', '“': 'Þ', '”': 'ß',
        '(': '¼', ')': '½', '{': '¿', '}': 'À', '=': '¾', '?': '\\', '-': '&', ',': ']', '.': '-',
        // Devanagari digits
        '०': 'å', '१': 'ƒ', '२': '„', '३': '…', '४': '†', '५': '‡', '६': 'ˆ', '७': '‰', '८': 'Š', '९': '‹'
    };

    var MAP = {};
    Object.keys(OTHER).forEach(function (k) { MAP[k] = OTHER[k]; });
    Object.keys(CONSONANTS).forEach(function (c) {
        var full = CONSONANTS[c][0];
        var half = CONSONANTS[c][1] || full + '~';
        MAP[c] = full;
        MAP[c + '्'] = half;
        MAP[c + '्र'] = full + 'z';
        MAP[c + '़'] = full + '+';
        MAP[c + '़्'] = half + '+';
    });
    Object.keys(SPECIAL).forEach(function (k) { MAP[k] = SPECIAL[k]; });
    MAP[REPH] = 'Z';

    var MAX_KEY = Object.keys(MAP).reduce(function (m, k) { return Math.max(m, k.length); }, 1);

    function convert(text) {
        if (!text) {
            return '';
        }
        var s = text.normalize('NFC')
            .replace(RE_REPH, '$1' + REPH)   // र्कि -> कि + Z
            .replace(RE_I, 'ि$1');      // कि  -> ि + क

        var out = '';
        var i = 0;
        while (i < s.length) {
            var len = Math.min(MAX_KEY, s.length - i);
            for (; len > 0; len--) {
                var key = s.substr(i, len);
                if (MAP[key] !== undefined) {
                    out += MAP[key];
                    break;
                }
            }
            if (len === 0) {
                out += s[i];   // anything unmapped (spaces, Latin, newlines) passes through
                len = 1;
            }
            i += len;
        }
        return out;
    }

    return {convert: convert};
})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = KRUTI;
}
