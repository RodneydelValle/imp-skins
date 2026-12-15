'use strict';
// Núcleo de IMP SKINS: una skin es una paleta de 13 colores. De esa paleta
// se genera el tema completo (colores de la interfaz + colores del código).

const HEX = /^#[0-9a-fA-F]{6}$/;

const BASE_DARK = 'IMP SKINS: Personalizado Oscuro';
const BASE_LIGHT = 'IMP SKINS: Personalizado Claro';
const UNIDAD06 = 'Unidad-06 8-bit';
const OUR_THEMES = [UNIDAD06, BASE_DARK, BASE_LIGHT];

const ROLES = [
  { key: 'bg', label: 'Fondo del editor' },
  { key: 'bgDeep', label: 'Fondo de barras' },
  { key: 'surface', label: 'Menús y ventanas' },
  { key: 'primary', label: 'Color principal' },
  { key: 'accent', label: 'Color de acento' },
  { key: 'text', label: 'Texto' },
  { key: 'muted', label: 'Comentarios' },
  { key: 'keyword', label: 'Palabras clave' },
  { key: 'func', label: 'Funciones' },
  { key: 'string', label: 'Textos entre comillas' },
  { key: 'number', label: 'Números' },
  { key: 'ok', label: 'Agregado / éxito' },
  { key: 'error', label: 'Errores' },
];

const PRESETS = [
  {
    id: 'unidad06',
    name: 'Unidad-06',
    author: 'IMP SKINS',
    dark: true,
    themeLabel: UNIDAD06,
    palette: {
      bg: '#0b1638', bgDeep: '#060c22', surface: '#12225a', primary: '#2f6bff',
      accent: '#ff7b1c', text: '#e8eeff', muted: '#5d6fa3', keyword: '#ff7b1c',
      func: '#4fd6ff', string: '#ffb380', number: '#ffd23f', ok: '#57f287', error: '#ff3d3d',
    },
  },
  {
    id: 'arena',
    name: 'Arena Momia',
    author: 'IMP SKINS',
    dark: true,
    palette: {
      bg: '#1e1710', bgDeep: '#140f0a', surface: '#2e2317', primary: '#2fb5a5',
      accent: '#e8b44a', text: '#f2e6cc', muted: '#8a7a5c', keyword: '#e8b44a',
      func: '#4fd1c5', string: '#c9e08a', number: '#ff8f5a', ok: '#9be07a', error: '#ff5a4a',
    },
  },
  {
    id: 'fosforo',
    name: 'Fósforo Verde',
    author: 'IMP SKINS',
    dark: true,
    palette: {
      bg: '#061a0d', bgDeep: '#031008', surface: '#0b2a15', primary: '#1f9e4a',
      accent: '#39ff7a', text: '#b8ffcc', muted: '#3f7a52', keyword: '#39ff7a',
      func: '#a8ff60', string: '#e0ff9a', number: '#ffe066', ok: '#39ff7a', error: '#ff5555',
    },
  },
  {
    id: 'papel',
    name: 'Papel Retro',
    author: 'IMP SKINS',
    dark: false,
    palette: {
      bg: '#f3ead7', bgDeep: '#e6d9bd', surface: '#fbf5e8', primary: '#2f5bd3',
      accent: '#e0601b', text: '#2a2233', muted: '#8b7f6a', keyword: '#c2410c',
      func: '#1d5fd1', string: '#2f7d32', number: '#a3239a', ok: '#2f7d32', error: '#c62828',
    },
  },
];

// ---------- utilidades de color ----------
function rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
function toHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function mix(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
function alpha(h, a) { return h + Math.round(a * 255).toString(16).padStart(2, '0'); }
function lum(h) {
  const [r, g, b] = rgb(h).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
// Color de texto legible encima de un fondo de color (barra de estado, botones...)
function readableOn(bgColor, p) {
  const light = lum(p.text) > lum(p.bgDeep) ? p.text : p.bgDeep;
  const dark = light === p.text ? p.bgDeep : p.text;
  const pick = lum(bgColor) > 0.3 ? dark : light;
  if (contrast(pick, bgColor) >= 3) return pick;
  return contrast('#ffffff', bgColor) >= contrast('#000000', bgColor) ? '#ffffff' : '#000000';
}

// ---------- tema completo a partir de la paleta ----------
function buildColors(p, dark) {
  const onAccent = readableOn(p.accent, p);
  const onPrimary = readableOn(p.primary, p);
  const onError = readableOn(p.error, p);
  const line = mix(p.primary, p.bgDeep, 0.35);       // líneas que separan paneles
  const soft = mix(p.primary, p.bg, 0.6);            // líneas suaves
  const dim = mix(p.text, p.bgDeep, 0.45);           // íconos y texto inactivo
  const brighten = c => mix(c, dark ? '#ffffff' : '#000000', 0.15);
  const none = '#00000000';

  return {
    focusBorder: p.accent,
    foreground: p.text,
    disabledForeground: p.muted,
    descriptionForeground: mix(p.text, p.muted, 0.5),
    errorForeground: p.error,
    'icon.foreground': p.text,
    'selection.background': alpha(p.primary, 0.5),
    'widget.shadow': none,
    'widget.border': p.primary,
    'scrollbar.shadow': none,
    'sash.hoverBorder': p.accent,
    'toolbar.hoverBackground': alpha(p.primary, 0.3),
    'textLink.foreground': p.func,
    'textLink.activeForeground': p.accent,
    'textPreformat.foreground': p.string,
    'textBlockQuote.background': p.surface,
    'textBlockQuote.border': p.accent,
    'textCodeBlock.background': p.bgDeep,
    'textSeparator.foreground': soft,

    'titleBar.activeBackground': p.bgDeep,
    'titleBar.activeForeground': p.text,
    'titleBar.inactiveBackground': p.bgDeep,
    'titleBar.inactiveForeground': dim,
    'titleBar.border': p.accent,
    'menubar.selectionBackground': p.accent,
    'menubar.selectionForeground': onAccent,
    'menu.background': p.surface,
    'menu.foreground': p.text,
    'menu.selectionBackground': p.accent,
    'menu.selectionForeground': onAccent,
    'menu.separatorBackground': soft,
    'menu.border': p.primary,
    'commandCenter.background': p.surface,
    'commandCenter.foreground': p.text,
    'commandCenter.border': line,
    'commandCenter.activeBackground': mix(p.surface, p.primary, 0.3),
    'commandCenter.activeBorder': p.accent,

    'activityBar.background': p.bgDeep,
    'activityBar.foreground': p.accent,
    'activityBar.inactiveForeground': dim,
    'activityBar.border': line,
    'activityBar.activeBorder': p.accent,
    'activityBar.activeBackground': mix(p.bgDeep, p.primary, 0.2),
    'activityBarBadge.background': p.accent,
    'activityBarBadge.foreground': onAccent,
    'activityBarTop.foreground': p.accent,
    'activityBarTop.inactiveForeground': dim,
    'activityBarTop.activeBorder': p.accent,

    'sideBar.background': p.bgDeep,
    'sideBar.foreground': p.text,
    'sideBar.border': line,
    'sideBarTitle.foreground': p.accent,
    'sideBarSectionHeader.background': p.surface,
    'sideBarSectionHeader.foreground': p.accent,
    'sideBarSectionHeader.border': line,

    'list.activeSelectionBackground': p.accent,
    'list.activeSelectionForeground': onAccent,
    'list.activeSelectionIconForeground': onAccent,
    'list.inactiveSelectionBackground': mix(p.bg, p.primary, 0.35),
    'list.inactiveSelectionForeground': p.text,
    'list.hoverBackground': mix(p.bg, p.primary, 0.2),
    'list.hoverForeground': p.text,
    'list.focusOutline': p.accent,
    'list.inactiveFocusOutline': line,
    'list.highlightForeground': p.number,
    'list.focusHighlightForeground': onAccent,
    'list.errorForeground': p.error,
    'list.warningForeground': p.number,
    'list.dropBackground': alpha(p.primary, 0.4),
    'tree.indentGuidesStroke': soft,

    'editorGroupHeader.tabsBackground': p.bgDeep,
    'editorGroupHeader.tabsBorder': line,
    'editorGroup.border': line,
    'editorGroup.dropBackground': alpha(p.primary, 0.3),
    'tab.activeBackground': p.bg,
    'tab.activeForeground': p.text,
    'tab.activeBorderTop': p.accent,
    'tab.activeBorder': p.bg,
    'tab.inactiveBackground': p.bgDeep,
    'tab.inactiveForeground': dim,
    'tab.border': p.bgDeep,
    'tab.hoverBackground': mix(p.bgDeep, p.primary, 0.2),
    'tab.unfocusedActiveBorderTop': p.primary,
    'tab.unfocusedActiveForeground': mix(p.text, p.bg, 0.25),
    'tab.unfocusedInactiveForeground': dim,
    'tab.modifiedBorder': p.number,
    'breadcrumb.background': p.bg,
    'breadcrumb.foreground': mix(p.text, p.bg, 0.3),
    'breadcrumb.focusForeground': p.text,
    'breadcrumb.activeSelectionForeground': p.accent,
    'breadcrumbPicker.background': p.surface,

    'editor.background': p.bg,
    'editor.foreground': p.text,
    'editorLineNumber.foreground': p.muted,
    'editorLineNumber.activeForeground': p.accent,
    'editorCursor.foreground': p.accent,
    'editorCursor.background': p.bg,
    'editor.selectionBackground': alpha(p.primary, 0.5),
    'editor.selectionHighlightBackground': alpha(p.primary, 0.25),
    'editor.inactiveSelectionBackground': alpha(p.primary, 0.25),
    'editor.wordHighlightBackground': alpha(p.func, 0.15),
    'editor.wordHighlightStrongBackground': alpha(p.accent, 0.2),
    'editor.findMatchBackground': alpha(p.accent, 0.55),
    'editor.findMatchBorder': p.accent,
    'editor.findMatchHighlightBackground': alpha(p.number, 0.25),
    'editor.lineHighlightBackground': mix(p.bg, p.primary, 0.1),
    'editor.lineHighlightBorder': none,
    'editor.rangeHighlightBackground': alpha(p.primary, 0.15),
    'editorWhitespace.foreground': alpha(p.muted, 0.45),
    'editorIndentGuide.background1': alpha(p.primary, 0.25),
    'editorIndentGuide.activeBackground1': p.primary,
    'editorRuler.foreground': soft,
    'editorBracketMatch.background': alpha(p.accent, 0.25),
    'editorBracketMatch.border': p.accent,
    'editorBracketHighlight.foreground1': p.accent,
    'editorBracketHighlight.foreground2': p.func,
    'editorBracketHighlight.foreground3': p.number,
    'editorBracketHighlight.foreground4': mix(p.primary, p.text, 0.45),
    'editorBracketHighlight.foreground5': p.string,
    'editorBracketHighlight.foreground6': p.ok,
    'editorBracketHighlight.unexpectedBracket.foreground': p.error,
    'editorError.foreground': p.error,
    'editorWarning.foreground': p.number,
    'editorInfo.foreground': p.func,
    'editorHint.foreground': p.muted,
    'editorLink.activeForeground': p.accent,
    'editorCodeLens.foreground': p.muted,
    'editorInlayHint.background': alpha(p.surface, 0.8),
    'editorInlayHint.foreground': p.muted,
    'editorGutter.background': p.bg,
    'editorGutter.addedBackground': p.ok,
    'editorGutter.modifiedBackground': p.number,
    'editorGutter.deletedBackground': p.error,
    'editorOverviewRuler.border': soft,
    'editorOverviewRuler.addedForeground': p.ok,
    'editorOverviewRuler.modifiedForeground': p.number,
    'editorOverviewRuler.deletedForeground': p.error,
    'editorOverviewRuler.errorForeground': p.error,
    'editorOverviewRuler.warningForeground': p.number,
    'editorWidget.background': p.surface,
    'editorWidget.foreground': p.text,
    'editorWidget.border': p.primary,
    'editorSuggestWidget.background': p.surface,
    'editorSuggestWidget.border': p.primary,
    'editorSuggestWidget.foreground': p.text,
    'editorSuggestWidget.highlightForeground': p.number,
    'editorSuggestWidget.selectedBackground': mix(p.surface, p.primary, 0.55),
    'editorSuggestWidget.selectedForeground': onPrimary,
    'editorSuggestWidget.focusHighlightForeground': p.number,
    'editorHoverWidget.background': p.surface,
    'editorHoverWidget.border': p.primary,
    'editorStickyScroll.background': p.bg,
    'editorStickyScrollHover.background': mix(p.bg, p.primary, 0.15),
    'peekView.border': p.accent,
    'peekViewEditor.background': p.bgDeep,
    'peekViewResult.background': p.surface,
    'peekViewTitle.background': p.surface,
    'peekViewTitleLabel.foreground': p.accent,
    'peekViewEditor.matchHighlightBackground': alpha(p.accent, 0.4),
    'peekViewResult.matchHighlightBackground': alpha(p.accent, 0.4),
    'peekViewResult.selectionBackground': alpha(p.primary, 0.5),

    'minimap.background': p.bg,
    'minimapSlider.background': alpha(p.primary, 0.25),
    'minimapSlider.hoverBackground': alpha(p.primary, 0.35),
    'minimapSlider.activeBackground': alpha(p.accent, 0.4),
    'scrollbarSlider.background': alpha(p.primary, 0.35),
    'scrollbarSlider.hoverBackground': alpha(p.accent, 0.5),
    'scrollbarSlider.activeBackground': p.accent,

    'diffEditor.insertedTextBackground': alpha(p.ok, 0.18),
    'diffEditor.removedTextBackground': alpha(p.error, 0.2),
    'diffEditor.insertedLineBackground': alpha(p.ok, 0.08),
    'diffEditor.removedLineBackground': alpha(p.error, 0.1),

    'input.background': p.bgDeep,
    'input.foreground': p.text,
    'input.border': line,
    'input.placeholderForeground': p.muted,
    'inputOption.activeBackground': alpha(p.accent, 0.35),
    'inputOption.activeBorder': p.accent,
    'inputOption.activeForeground': p.text,
    'inputValidation.errorBackground': p.bgDeep,
    'inputValidation.errorBorder': p.error,
    'inputValidation.warningBackground': p.bgDeep,
    'inputValidation.warningBorder': p.number,
    'inputValidation.infoBackground': p.bgDeep,
    'inputValidation.infoBorder': p.func,
    'dropdown.background': p.bgDeep,
    'dropdown.foreground': p.text,
    'dropdown.border': line,
    'dropdown.listBackground': p.surface,
    'button.background': p.accent,
    'button.foreground': onAccent,
    'button.hoverBackground': brighten(p.accent),
    'button.separator': alpha(onAccent, 0.4),
    'button.secondaryBackground': p.primary,
    'button.secondaryForeground': onPrimary,
    'button.secondaryHoverBackground': brighten(p.primary),
    'checkbox.background': p.bgDeep,
    'checkbox.border': line,
    'checkbox.foreground': p.accent,
    'badge.background': p.accent,
    'badge.foreground': onAccent,
    'progressBar.background': p.accent,
    'keybindingLabel.background': p.surface,
    'keybindingLabel.foreground': p.text,
    'keybindingLabel.border': line,
    'keybindingLabel.bottomBorder': p.primary,
    'pickerGroup.foreground': p.accent,
    'pickerGroup.border': soft,
    'quickInput.background': p.surface,
    'quickInput.foreground': p.text,
    'quickInputTitle.background': p.bgDeep,
    'quickInputList.focusBackground': p.accent,
    'quickInputList.focusForeground': onAccent,
    'quickInputList.focusIconForeground': onAccent,
    'settings.headerForeground': p.accent,
    'settings.modifiedItemIndicator': p.accent,
    'settings.focusedRowBackground': alpha(p.primary, 0.12),
    'settings.focusedRowBorder': line,
    'notifications.background': p.surface,
    'notifications.foreground': p.text,
    'notifications.border': line,
    'notificationCenterHeader.background': p.bgDeep,
    'notificationCenterHeader.foreground': p.accent,
    'notificationToast.border': p.accent,
    'notificationLink.foreground': p.func,
    'notificationsErrorIcon.foreground': p.error,
    'notificationsWarningIcon.foreground': p.number,
    'notificationsInfoIcon.foreground': p.func,

    'panel.background': p.bgDeep,
    'panel.border': line,
    'panelTitle.activeForeground': p.accent,
    'panelTitle.activeBorder': p.accent,
    'panelTitle.inactiveForeground': dim,
    'panelInput.border': line,
    'panelSection.border': line,
    'panelSectionHeader.background': p.surface,

    'statusBar.background': p.accent,
    'statusBar.foreground': onAccent,
    'statusBar.border': p.accent,
    'statusBar.focusBorder': onAccent,
    'statusBar.noFolderBackground': p.primary,
    'statusBar.noFolderForeground': onPrimary,
    'statusBar.debuggingBackground': p.error,
    'statusBar.debuggingForeground': onError,
    'statusBarItem.hoverBackground': mix(p.accent, p.bgDeep, 0.25),
    'statusBarItem.activeBackground': mix(p.accent, p.bgDeep, 0.4),
    'statusBarItem.remoteBackground': p.primary,
    'statusBarItem.remoteForeground': onPrimary,
    'statusBarItem.prominentBackground': p.primary,
    'statusBarItem.prominentForeground': onPrimary,
    'statusBarItem.errorBackground': p.error,
    'statusBarItem.errorForeground': onError,

    'terminal.background': p.bgDeep,
    'terminal.foreground': p.text,
    'terminal.border': line,
    'terminalCursor.foreground': p.accent,
    'terminalCursor.background': p.bgDeep,
    'terminal.selectionBackground': alpha(p.primary, 0.45),
    'terminal.ansiBlack': mix(p.bgDeep, p.muted, 0.4),
    'terminal.ansiRed': p.error,
    'terminal.ansiGreen': p.ok,
    'terminal.ansiYellow': p.number,
    'terminal.ansiBlue': p.primary,
    'terminal.ansiMagenta': mix(p.error, p.primary, 0.5),
    'terminal.ansiCyan': p.func,
    'terminal.ansiWhite': mix(p.text, p.bg, 0.15),
    'terminal.ansiBrightBlack': p.muted,
    'terminal.ansiBrightRed': brighten(p.error),
    'terminal.ansiBrightGreen': brighten(p.ok),
    'terminal.ansiBrightYellow': brighten(p.number),
    'terminal.ansiBrightBlue': brighten(p.primary),
    'terminal.ansiBrightMagenta': brighten(mix(p.error, p.primary, 0.5)),
    'terminal.ansiBrightCyan': brighten(p.func),
    'terminal.ansiBrightWhite': dark ? '#ffffff' : p.text,

    'gitDecoration.addedResourceForeground': p.ok,
    'gitDecoration.untrackedResourceForeground': p.ok,
    'gitDecoration.modifiedResourceForeground': p.number,
    'gitDecoration.deletedResourceForeground': p.error,
    'gitDecoration.conflictingResourceForeground': p.accent,
    'gitDecoration.ignoredResourceForeground': p.muted,

    'debugToolBar.background': p.surface,
    'welcomePage.tileBackground': p.surface,
    'walkThrough.embeddedEditorBackground': p.bgDeep,
  };
}

function buildTokenColors(p) {
  const type = mix(p.primary, p.text, 0.45);
  const prop = mix(p.text, p.func, 0.35);
  const param = mix(p.text, p.number, 0.3);
  const punct = mix(p.text, p.muted, 0.5);
  const r = (name, scope, foreground, fontStyle) => ({
    name, scope, settings: fontStyle === undefined ? { foreground } : { foreground, fontStyle },
  });
  return [
    r('Comentarios', ['comment', 'punctuation.definition.comment'], p.muted, ''),
    r('Palabras clave', ['keyword', 'keyword.control', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python'], p.keyword),
    r('Operadores y puntuación', ['keyword.operator', 'punctuation', 'meta.brace'], punct),
    r('Strings', ['string', 'string.quoted', 'string.template', 'punctuation.definition.string'], p.string),
    r('Escapes y regex', ['constant.character.escape', 'string.regexp'], p.func),
    r('Números y constantes', ['constant.numeric', 'constant.language', 'support.constant', 'constant.character'], p.number),
    r('Funciones', ['entity.name.function', 'support.function', 'meta.function-call.generic', 'variable.function'], p.func),
    r('Tipos y clases', ['entity.name.type', 'entity.name.class', 'support.class', 'support.type', 'entity.other.inherited-class', 'entity.name.namespace'], type),
    r('Variables', ['variable', 'variable.other.readwrite', 'meta.definition.variable'], p.text),
    r('Parámetros', ['variable.parameter'], param),
    r('this / self', ['variable.language', 'variable.parameter.function.language.special.self'], p.accent),
    r('Propiedades', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name'], prop),
    r('Claves JSON', ['support.type.property-name.json'], p.func),
    r('Etiquetas HTML', ['entity.name.tag', 'punctuation.definition.tag'], p.keyword),
    r('Atributos HTML', ['entity.other.attribute-name'], p.number),
    r('Decoradores', ['meta.decorator', 'entity.name.function.decorator', 'punctuation.decorator'], p.accent),
    r('Títulos Markdown', ['markup.heading', 'entity.name.section'], p.accent, 'bold'),
    r('Negrita', ['markup.bold'], p.number, 'bold'),
    r('Cursiva', ['markup.italic'], p.string, 'italic'),
    r('Código Markdown', ['markup.inline.raw', 'markup.fenced_code'], p.string),
    r('Enlaces', ['markup.underline.link', 'string.other.link'], p.func),
    r('Agregado', ['markup.inserted'], p.ok),
    r('Borrado', ['markup.deleted', 'invalid', 'invalid.illegal'], p.error),
    r('Cambiado', ['markup.changed'], p.number),
  ];
}

function buildTheme(name, palette, dark) {
  return {
    name,
    type: dark ? 'dark' : 'light',
    semanticHighlighting: true,
    colors: buildColors(palette, dark),
    tokenColors: buildTokenColors(palette),
  };
}

// ---------- validación y compartir ----------
function cleanText(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 40);
}

// Acepta cualquier cosa (archivo, código, galería) y devuelve una skin limpia:
// solo nombre, autor, modo y los 13 colores en hex. Todo lo demás se descarta.
function sanitizeSkin(raw) {
  if (!raw || typeof raw !== 'object' || !raw.palette || typeof raw.palette !== 'object') {
    throw new Error('Eso no parece una skin de IMP SKINS.');
  }
  const fallback = PRESETS[0].palette;
  const palette = {};
  let found = 0;
  for (const { key } of ROLES) {
    const v = raw.palette[key];
    if (typeof v === 'string' && HEX.test(v)) { palette[key] = v.toLowerCase(); found++; }
    else palette[key] = fallback[key];
  }
  if (found < 3) throw new Error('La skin no trae colores válidos.');
  return {
    name: cleanText(raw.name) || 'Skin sin nombre',
    author: cleanText(raw.author),
    dark: raw.dark !== false,
    palette,
  };
}

const CODE_PREFIX = 'IMP1.';

function toShareable(skin) {
  return { impSkin: 1, name: skin.name, author: skin.author, dark: skin.dark, palette: skin.palette };
}

function encodeSkin(skin) {
  return CODE_PREFIX + Buffer.from(JSON.stringify(toShareable(skin)), 'utf8').toString('base64');
}

function decodeSkin(text) {
  const t = String(text || '').trim();
  if (t.length > 20000) throw new Error('El código es demasiado largo.');
  if (t.startsWith('{')) return sanitizeSkin(JSON.parse(t));
  const body = t.replace(/\s+/g, '');
  if (!body.startsWith(CODE_PREFIX)) throw new Error('El código debe empezar con ' + CODE_PREFIX);
  let json;
  try { json = JSON.parse(Buffer.from(body.slice(CODE_PREFIX.length), 'base64').toString('utf8')); }
  catch { throw new Error('El código está incompleto o mal copiado.'); }
  return sanitizeSkin(json);
}

module.exports = {
  HEX, ROLES, PRESETS, BASE_DARK, BASE_LIGHT, UNIDAD06, OUR_THEMES,
  buildTheme, sanitizeSkin, encodeSkin, decodeSkin, toShareable, mix,
};
