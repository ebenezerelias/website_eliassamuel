const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../bamini.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source.slice(0, source.indexOf('window.restoreBamini')), context);
const encode = text => context.encodeBamini(text);

// Font-specific slots verified visually against BAMINI-Tamil44.ttf.
assert.equal(encode('ளூ'), '@');
assert.equal(encode('ஜு'), '[§');
assert.equal(encode('ஸு'), ']§');
assert.equal(encode('ஷு'), '\\§');
assert.equal(encode('ஹு'), String.fromCharCode(96) + '§');
assert.equal(encode('ஸ்ரீ'), '=');
assert.equal(encode('ழூ'), '*');

// Canonically equivalent vowel sequences must produce identical glyphs.
for (const word of ['கொ', 'கோ', 'கௌ', 'கோவில்', 'கௌரவம்']) {
  assert.equal(encode(word.normalize('NFD')), encode(word));
}
// Never silently substitute a different letter for an unsupported syllable.
for (const word of ['ஙு', 'ஙூ', 'ஞு', 'ஞூ', 'அஙு', '௧', '்']) {
  assert.equal(encode(word), null);
}
assert.equal(encode('எலியாஸ்'), 'vypah];');
assert.equal(encode('சாமுவேல்'), 'rhKNty;');
console.log('Bamini font mapping and Unicode normalization checks passed.');
