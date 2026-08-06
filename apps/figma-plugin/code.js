// TFS Token Sync — applies a three-forma-styli DTCG token file to a Figma file.
//
// Reads `tokens.dtcg.json` as produced by `tfs build --format dtcg` and materialises it as:
//   color       -> Variables in the "Color" collection (one mode per TFS theme)
//   dimension   -> Variables in the "Size" collection
//   typography  -> Text styles
//   shadow      -> Effect styles, with layer colours bound to Color variables
//
// duration / easing / transition are deliberately NOT applied — see UNAPPLIABLE below.

figma.showUI(__html__, { width: 460, height: 620 });

// --- Conversion constants -----------------------------------------------------
// TFS authors font sizes and letter spacing in rem. Figma has no notion of a root
// font size, so every rem is resolved against this value. It must match the
// browser root size the design system assumes.
const ROOT_PX = 16;

const COLOR_COLLECTION = 'Color';
const SIZE_COLLECTION = 'Size';

const COLOR_SCOPES = ['ALL_FILLS', 'STROKE_COLOR', 'EFFECT_COLOR'];

// TFS token groups that have no representable Figma home. Figma cannot bind a
// variable to a prototype transition, and has no easing or duration primitive,
// so these are reported rather than faked.
const UNAPPLIABLE = ['duration', 'easing', 'transition'];

// --- Small helpers ------------------------------------------------------------

// rem->px and unitless->percent conversions produce binary-float noise
// (1.225 * 100 = 122.50000000000001). Figma stores what it is given, so round.
const round = (n) => Math.round(n * 1000) / 1000;

function entriesOf(group) {
  if (!group) return [];
  return Object.keys(group)
    .filter((k) => k.charAt(0) !== '$')
    .map((k) => [k, group[k]]);
}

// Resolve a DTCG dimension ({value, unit}) to Figma pixels.
function toPx(dimension) {
  if (!dimension || typeof dimension.value !== 'number') {
    throw new Error('Expected a DTCG dimension object, got ' + JSON.stringify(dimension));
  }
  if (dimension.unit === 'px') return round(dimension.value);
  if (dimension.unit === 'rem') return round(dimension.value * ROOT_PX);
  throw new Error('Unsupported dimension unit "' + dimension.unit + '" (expected px or rem)');
}

// DTCG colour object -> Figma RGBA (0..1 channels).
function toRGBA(value) {
  if (!value || !Array.isArray(value.components)) {
    throw new Error('Expected a DTCG color object, got ' + JSON.stringify(value));
  }
  const c = value.components;
  return {
    r: c[0],
    g: c[1],
    b: c[2],
    a: typeof value.alpha === 'number' ? value.alpha : 1,
  };
}

// --- Naming -------------------------------------------------------------------
//
// TFS colour keys are ambiguous to parse positionally: `clr-shimmer-a-a-min` has
// family "shimmer-a" and alpha variant "min", while `clr-network-berachain-bartio`
// is a family with no variant at all. The generated `$description` disambiguates
// them exactly, so it is the authority and the key is only a fallback.
const ALPHA_DESC = /^(.+) \(alpha: (.+)\)$/;

function colorVariableName(key, token) {
  const desc = token.$description;
  const match = desc ? desc.match(ALPHA_DESC) : null;
  if (match) return 'clr/' + match[1] + '/' + match[2];
  return 'clr/' + key.replace(/^clr-/, '');
}

// `sp-1` -> `sp/1`, `bdw` -> `bdw`. Only the first segment becomes a group.
function slashFirstSegment(key) {
  const i = key.indexOf('-');
  return i === -1 ? key : key.slice(0, i) + '/' + key.slice(i + 1);
}

// --- Font resolution ----------------------------------------------------------
//
// TFS emits numeric font weights; Figma addresses fonts by style name, and the
// spelling varies by foundry ("Extrabold" / "ExtraBold" / "Extra Bold"). Resolve
// against the styles the running Figma instance actually has, and fail loudly if
// no candidate matches rather than silently substituting a different weight.
const WEIGHT_CANDIDATES = {
  100: ['Thin', 'Hairline'],
  200: ['Extralight', 'ExtraLight', 'Extra Light', 'Ultralight', 'UltraLight'],
  300: ['Light'],
  400: ['Regular', 'Normal', 'Book'],
  500: ['Medium'],
  600: ['Semibold', 'SemiBold', 'Semi Bold', 'Demibold', 'DemiBold'],
  700: ['Bold'],
  800: ['Extrabold', 'ExtraBold', 'Extra Bold', 'Ultrabold', 'UltraBold'],
  900: ['Black', 'Heavy'],
};

function buildFontIndex(availableFonts) {
  const index = {};
  for (const f of availableFonts) {
    const fam = f.fontName.family;
    if (!index[fam]) index[fam] = [];
    index[fam].push(f.fontName.style);
  }
  return index;
}

function resolveFontName(fontIndex, family, weight) {
  const styles = fontIndex[family];
  if (!styles) {
    throw new Error(
      'Font family "' + family + '" is not available in this Figma instance. ' +
      'Install it locally and run this plugin from the Figma desktop app.'
    );
  }
  const candidates = WEIGHT_CANDIDATES[weight] || [];
  for (const style of candidates) {
    if (styles.indexOf(style) !== -1) return { family: family, style: style };
  }
  throw new Error(
    'Font "' + family + '" has no style matching weight ' + weight +
    '. Available styles: ' + styles.join(', ')
  );
}

// --- Variable collection plumbing --------------------------------------------

async function ensureCollection(name, modeNames) {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  let collection = existing.filter((c) => c.name === name)[0];

  if (!collection) {
    collection = figma.variables.createVariableCollection(name);
    // A new collection ships with one unnamed mode; repurpose it as the first.
    collection.renameMode(collection.modes[0].modeId, modeNames[0]);
  }

  const modeIds = {};
  for (const modeName of modeNames) {
    const found = collection.modes.filter((m) => m.name === modeName)[0];
    modeIds[modeName] = found ? found.modeId : collection.addMode(modeName);
  }
  return { collection: collection, modeIds: modeIds };
}

async function indexVariables(collection) {
  const byName = {};
  for (const id of collection.variableIds) {
    const v = await figma.variables.getVariableByIdAsync(id);
    if (v) byName[v.name] = v;
  }
  return byName;
}

function ensureVariable(existingByName, name, collection, type, report) {
  const found = existingByName[name];
  if (found) {
    report.updated.push(name);
    return found;
  }
  report.created.push(name);
  const created = figma.variables.createVariable(name, collection, type);
  existingByName[name] = created;
  return created;
}

// --- Appliers -----------------------------------------------------------------

// Figma stores colour values in the document's own profile. Feeding it components
// resolved for a different space is a silent fidelity loss, so surface it.
const PROFILE_FOR_SPACE = { 'srgb': 'SRGB', 'display-p3': 'DISPLAY_P3' };

function checkColorProfile(items, report) {
  const first = items.filter((p) => p[1].$value && p[1].$value.colorSpace)[0];
  if (!first) return;
  const tokenSpace = first[1].$value.colorSpace;
  const docProfile = figma.root.documentColorProfile;
  const expected = PROFILE_FOR_SPACE[tokenSpace];

  if (expected && expected !== docProfile) {
    report.warnings.push(
      'Colour space mismatch: tokens are "' + tokenSpace + '" but this document is ' +
      docProfile + '. Colours were applied as given, but will not match the browser ' +
      'exactly. Align the TFS design target colourSpace with the document profile.'
    );
  }
}

async function applyColors(tokens, report) {
  const colorGroup = tokens.color;
  if (!colorGroup) throw new Error('Token file has no "color" group');

  const items = entriesOf(colorGroup);
  checkColorProfile(items, report);

  // Mode names come from the TFS extension block, which carries every theme.
  const modeNames = [];
  for (const pair of items) {
    const ext = pair[1].$extensions && pair[1].$extensions['com.three-forma-styli'];
    if (ext && ext.modes) {
      for (const m of Object.keys(ext.modes)) {
        if (modeNames.indexOf(m) === -1) modeNames.push(m);
      }
    }
  }
  if (modeNames.length === 0) throw new Error('No TFS colour modes found in token file');

  const ensured = await ensureCollection(COLOR_COLLECTION, modeNames);
  const collection = ensured.collection;
  const modeIds = ensured.modeIds;
  const existing = await indexVariables(collection);

  const seen = {};
  const aliasLookup = {}; // token key -> Figma variable, for shadow colour binding

  for (const pair of items) {
    const key = pair[0];
    const token = pair[1];
    const name = colorVariableName(key, token);
    seen[name] = true;

    const variable = ensureVariable(existing, name, collection, 'COLOR', report);
    variable.scopes = COLOR_SCOPES;
    variable.description = token.$description || '';

    const ext = token.$extensions && token.$extensions['com.three-forma-styli'];
    const modes = (ext && ext.modes) || {};
    for (const modeName of modeNames) {
      const modeValue = modes[modeName] || token.$value;
      variable.setValueForMode(modeIds[modeName], toRGBA(modeValue));
    }

    aliasLookup[key] = variable;
  }

  report.stale = report.stale.concat(
    Object.keys(existing).filter((n) => !seen[n]).map((n) => COLOR_COLLECTION + ' / ' + n)
  );
  report.modes = modeNames;
  return aliasLookup;
}

async function applyDimensions(tokens, report) {
  const group = tokens.dimension;
  if (!group) return;

  const ensured = await ensureCollection(SIZE_COLLECTION, ['default']);
  const collection = ensured.collection;
  const modeId = ensured.modeIds['default'];
  const existing = await indexVariables(collection);

  const scopeFor = (name) => {
    if (name.indexOf('sp/') === 0) return ['WIDTH_HEIGHT', 'GAP'];
    if (name.indexOf('gap/') === 0) return ['GAP'];
    if (name.indexOf('fs/') === 0) return ['FONT_SIZE'];
    if (name.indexOf('bdr/') === 0) return ['CORNER_RADIUS'];
    if (name === 'bdw') return ['STROKE_FLOAT'];
    return ['WIDTH_HEIGHT'];
  };

  const seen = {};
  for (const pair of entriesOf(group)) {
    const name = slashFirstSegment(pair[0]);
    seen[name] = true;
    const variable = ensureVariable(existing, name, collection, 'FLOAT', report);
    variable.scopes = scopeFor(name);
    variable.setValueForMode(modeId, toPx(pair[1].$value));
  }

  report.stale = report.stale.concat(
    Object.keys(existing).filter((n) => !seen[n]).map((n) => SIZE_COLLECTION + ' / ' + n)
  );
}

async function applyTypography(tokens, report) {
  const group = tokens.typography;
  if (!group) return;

  const fontIndex = buildFontIndex(await figma.listAvailableFontsAsync());
  const existing = await figma.getLocalTextStylesAsync();
  const byName = {};
  for (const s of existing) byName[s.name] = s;

  for (const pair of entriesOf(group)) {
    const key = pair[0];
    const value = pair[1].$value;
    const name = slashFirstSegment(key);

    // fontFamily is a CSS stack; the first entry is the real face. The rest are
    // TFS metric-adjusted fallbacks that only exist in the browser.
    const family = value.fontFamily[0];

    let fontName;
    try {
      fontName = resolveFontName(fontIndex, family, value.fontWeight);
    } catch (e) {
      report.skippedTextStyles.push(name + ' — ' + e.message);
      continue;
    }

    await figma.loadFontAsync(fontName);

    let style = byName[name];
    if (style) {
      report.updated.push('text style ' + name);
    } else {
      style = figma.createTextStyle();
      style.name = name;
      byName[name] = style;
      report.created.push('text style ' + name);
    }

    style.fontName = fontName;
    style.fontSize = toPx(value.fontSize);
    style.letterSpacing = { unit: 'PIXELS', value: toPx(value.letterSpacing) };
    // TFS line heights are unitless multipliers; Figma expresses that as a percentage.
    style.lineHeight = { unit: 'PERCENT', value: round(value.lineHeight * 100) };
    style.description = family + ' ' + value.fontWeight + ' · ' + key;
  }
}

async function applyShadows(tokens, aliasLookup, report) {
  const group = tokens.shadow;
  if (!group) return;

  const existing = await figma.getLocalEffectStylesAsync();
  const byName = {};
  for (const s of existing) byName[s.name] = s;

  for (const pair of entriesOf(group)) {
    const key = pair[0];
    const name = slashFirstSegment(key);
    const layers = Array.isArray(pair[1].$value) ? pair[1].$value : [pair[1].$value];

    let style = byName[name];
    if (style) {
      report.updated.push('effect style ' + name);
    } else {
      style = figma.createEffectStyle();
      style.name = name;
      byName[name] = style;
      report.created.push('effect style ' + name);
    }

    const effects = [];
    let failed = null;

    for (const layer of layers) {
      // Shadow colours are DTCG aliases like `{color.clr-neu-a-lo-x}`. Binding the
      // effect to the underlying variable is what makes shadows follow theme modes.
      const aliasMatch = typeof layer.color === 'string'
        ? layer.color.match(/^\{color\.(.+)\}$/)
        : null;
      if (!aliasMatch) {
        failed = 'unresolvable colour ' + JSON.stringify(layer.color);
        break;
      }
      const variable = aliasLookup[aliasMatch[1]];
      if (!variable) {
        failed = 'alias target "' + aliasMatch[1] + '" not found among colour variables';
        break;
      }

      let effect = {
        type: 'DROP_SHADOW',
        // Placeholder; the variable binding below supplies the real colour.
        color: { r: 0, g: 0, b: 0, a: 1 },
        offset: { x: toPx(layer.offsetX), y: toPx(layer.offsetY) },
        radius: toPx(layer.blur),
        spread: toPx(layer.spread),
        visible: true,
        blendMode: 'NORMAL',
      };
      effect = figma.variables.setBoundVariableForEffect(effect, 'color', variable);
      effects.push(effect);
    }

    if (failed) {
      report.skippedEffectStyles.push(name + ' — ' + failed);
      continue;
    }
    style.effects = effects;
    style.description = key;
  }
}

// --- Entry point --------------------------------------------------------------

async function apply(tokens) {
  const report = {
    created: [],
    updated: [],
    stale: [],
    skippedTextStyles: [],
    skippedEffectStyles: [],
    notApplied: [],
    warnings: [],
    modes: [],
  };

  const aliasLookup = await applyColors(tokens, report);
  await applyDimensions(tokens, report);
  await applyTypography(tokens, report);
  await applyShadows(tokens, aliasLookup, report);

  for (const groupName of UNAPPLIABLE) {
    const count = entriesOf(tokens[groupName]).length;
    if (count > 0) report.notApplied.push(groupName + ' (' + count + ' tokens)');
  }

  return report;
}

figma.ui.onmessage = async (msg) => {
  if (msg.type !== 'apply') return;
  try {
    const tokens = JSON.parse(msg.json);
    const report = await apply(tokens);
    figma.ui.postMessage({ type: 'done', report: report });
  } catch (e) {
    figma.ui.postMessage({ type: 'error', message: e.message, stack: String(e.stack || '') });
  }
};
