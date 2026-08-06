// Offline verification: stubs the Figma Plugin API, runs the real code.js against
// the real generated token file, and reports what would happen.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Path to a generated tokens.dtcg.json. Pass one as the first non-flag argument,
// or drop a copy next to this file as `tokens.dtcg.json`.
const TOKENS =
	process.argv.slice(2).find((a) => !a.startsWith('--')) ??
	path.join(__dirname, 'tokens.dtcg.json');

if (!fs.existsSync(TOKENS)) {
	console.error(
		`No token file at ${TOKENS}\n` +
			`Usage: node harness.js [path/to/tokens.dtcg.json] [--with-supreme]`
	);
	process.exit(1);
}

// --- Fake Figma state ---------------------------------------------------------
let modeSeq = 0;
let varSeq = 0;
const collections = [];
const textStyles = [];
const effectStyles = [];
const variablesById = {};

// Seed the file's CURRENT state so we exercise the update/stale paths, not just create.
function seedExisting() {
  const current = JSON.parse(fs.readFileSync(path.join(__dirname, 'existing-figma-state.json'), 'utf8'));
  for (const c of current.collections) {
    const col = makeCollection(c.name, c.modes);
    for (const v of c.variables) {
      const variable = makeVariable(v.name, col, v.type);
      variable.description = v.description || '';
    }
  }
}

function makeCollection(name, modeNames) {
  const modes = modeNames.map((n) => ({ name: n, modeId: 'm' + modeSeq++ }));
  const col = {
    name,
    id: 'col:' + name,
    modes,
    variableIds: [],
    renameMode(id, newName) {
      modes.find((m) => m.modeId === id).name = newName;
    },
    addMode(newName) {
      const m = { name: newName, modeId: 'm' + modeSeq++ };
      modes.push(m);
      return m.modeId;
    },
  };
  collections.push(col);
  return col;
}

function makeVariable(name, collection, type) {
  const v = {
    id: 'var' + varSeq++,
    name,
    resolvedType: type,
    scopes: ['ALL_SCOPES'],
    description: '',
    valuesByMode: {},
    setValueForMode(modeId, value) {
      this.valuesByMode[modeId] = value;
    },
  };
  variablesById[v.id] = v;
  collection.variableIds.push(v.id);
  return v;
}

// Fonts: mirror what the CLOUD instance reports (no Supreme) so we can see the
// skip path; flip SUPREME_INSTALLED to model the desktop app.
const SUPREME_INSTALLED = process.argv.indexOf('--with-supreme') !== -1;
const fontList = [];
const addFamily = (family, styles) => styles.forEach((s) => fontList.push({ fontName: { family, style: s } }));
addFamily('JetBrains Mono', ['Thin', 'ExtraLight', 'Light', 'Regular', 'Medium', 'Bold', 'ExtraBold', 'Italic']);
addFamily('Inter', ['Thin', 'Extra Light', 'Light', 'Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold', 'Black']);
if (SUPREME_INSTALLED) {
  addFamily('Supreme', ['Thin', 'Extralight', 'Light', 'Regular', 'Medium', 'Bold', 'Extrabold']);
}

const loadedFonts = [];

const figma = { root: { documentColorProfile: "DISPLAY_P3" },
  showUI() {},
  ui: { postMessage(m) { figma.__out = m; }, onmessage: null },
  listAvailableFontsAsync: async () => fontList,
  loadFontAsync: async (fn) => {
    if (!fontList.some((f) => f.fontName.family === fn.family && f.fontName.style === fn.style)) {
      throw new Error('font not available: ' + fn.family + ' ' + fn.style);
    }
    loadedFonts.push(fn.family + ' ' + fn.style);
  },
  getLocalTextStylesAsync: async () => textStyles,
  getLocalEffectStylesAsync: async () => effectStyles,
  createTextStyle() { const s = { name: '', type: 'TEXT' }; textStyles.push(s); return s; },
  createEffectStyle() { const s = { name: '', type: 'EFFECT' }; effectStyles.push(s); return s; },
  variables: {
    getLocalVariableCollectionsAsync: async () => collections,
    getVariableByIdAsync: async (id) => variablesById[id],
    createVariableCollection: (name) => makeCollection(name, ['Mode 1']),
    createVariable: (name, collection, type) => makeVariable(name, collection, type),
    setBoundVariableForEffect(effect, field, variable) {
      return Object.assign({}, effect, {
        boundVariables: Object.assign({}, effect.boundVariables, { [field]: { id: variable.id } }),
      });
    },
  },
};

seedExisting();

// --- Run the real plugin code -------------------------------------------------
const source = fs.readFileSync(path.join(__dirname, 'code.js'), 'utf8');
const context = vm.createContext({ figma, __html__: '', console, JSON, Object, Array, Math, String, Error });
vm.runInContext(source, context);

(async () => {
  const tokens = JSON.parse(fs.readFileSync(TOKENS, 'utf8'));
  await figma.ui.onmessage({ type: 'apply', json: JSON.stringify(tokens) });

  const out = figma.__out;
  if (out.type === 'error') {
    console.log('ERROR:', out.message);
    console.log(out.stack);
    process.exit(1);
  }

  const r = out.report;
  console.log('supreme installed in this run:', SUPREME_INSTALLED);
  console.log('modes:', r.modes.join(', '));
  console.log('created:', r.created.length, '| updated:', r.updated.length);
  console.log('warnings:', r.warnings.length);
  r.warnings.forEach((w) => console.log('   !', w));
  console.log('stale (reported, not deleted):', r.stale);
  console.log('not applied:', r.notApplied);
  console.log('skipped text styles:', r.skippedTextStyles.length);
  r.skippedTextStyles.forEach((s) => console.log('   -', s));
  console.log('skipped effect styles:', r.skippedEffectStyles.length);
  r.skippedEffectStyles.forEach((s) => console.log('   -', s));

  console.log('\ncreated (first 12):', r.created.slice(0, 12));

  // Spot-check conversions
  const size = collections.find((c) => c.name === 'Size');
  const fsMin = variablesById[size.variableIds.find((id) => variablesById[id].name === 'fs/min')];
  const spMin = variablesById[size.variableIds.find((id) => variablesById[id].name === 'sp/min')];
  console.log('\nCONVERSION CHECKS');
  console.log('  fs/min (0.625rem -> px):', fsMin.valuesByMode[size.modes[0].modeId], '(expect 10)');
  console.log('  sp/min (4px):', spMin.valuesByMode[size.modes[0].modeId], '(expect 4)');
  console.log('  fs/min scopes:', fsMin.scopes);

  const color = collections.find((c) => c.name === 'Color');
  const shimmer = variablesById[color.variableIds.find((id) => variablesById[id].name === 'clr/shimmer-a/min')];
  console.log('  clr/shimmer-a/min exists:', !!shimmer, '| scopes:', shimmer && shimmer.scopes);
  const robin = color.variableIds.find((id) => variablesById[id].name === 'clr/network-robinhood/max');
  console.log('  clr/network-robinhood/max created:', !!robin);

  const ts = textStyles.filter((s) => s.name);
  console.log('\nTEXT STYLES:', ts.length);
  ts.slice(0, 4).forEach((s) => console.log('  ', s.name, JSON.stringify({ font: s.fontName, size: s.fontSize, ls: s.letterSpacing, lh: s.lineHeight })));

  const es = effectStyles.filter((s) => s.name);
  console.log('\nEFFECT STYLES:', es.length);
  const multi = es.find((s) => s.name === 'box/primary');
  console.log('  box/primary layers:', multi && multi.effects.length);
  console.log('  box/primary layer 0:', JSON.stringify(multi && multi.effects[0]));
})();
