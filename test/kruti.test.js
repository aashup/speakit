// Run: node test/kruti.test.js
var assert = require('assert');
var KRUTI = require('../js/kruti.js');

var cases = {
    'भारत': 'Hkkjr',
    'सरकार': 'ljdkj',
    'मेरा नाम राम है।': 'esjk uke jke gSA',
    // short-i matra moves before the whole cluster
    'हिंदी': 'fganh',
    'स्थिति': 'fLFkfr',
    'विद्यालय': 'fo|ky;',
    // reph moves after the cluster and its vowel signs
    'धर्म': '/keZ',
    'पूर्व': 'iwoZ',
    'आशीर्वाद': "vk'khokZn",
    'कीर्ति': 'dhfrZ',
    // conjuncts and ्र
    'प्रधानमंत्री': 'iz/kkuea=h',
    'श्रीमती': 'Jherh',
    'क्षेत्र': '{ks=',
    'ज्ञान': 'Kku',
    'उत्तर प्रदेश': "mÙkj izns'k",
    'शुद्ध': "'kq)",
    'रुपया': '#i;k',
    // matras, nukta, digits
    'कृपया': 'd`i;k',
    'सड़क': 'lM+d',
    '२०२६': '„å„ˆ'
};

var failed = 0;
Object.keys(cases).forEach(function (input) {
    try {
        assert.strictEqual(KRUTI.convert(input), cases[input]);
    } catch (e) {
        failed++;
        console.error('FAIL', input, '->', e.actual, 'expected', e.expected);
    }
});
console.log((Object.keys(cases).length - failed) + '/' + Object.keys(cases).length + ' passed');
process.exit(failed ? 1 : 0);
