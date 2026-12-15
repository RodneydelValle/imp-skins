'use strict';
const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const S = require('./lib/skins');

const G = vscode.ConfigurationTarget.Global;
const FONT_NAME = 'Departure Mono';
const FONT_FILE = 'DepartureMono-Regular.otf';
const FONT_FAMILY = `'${FONT_NAME}', Consolas, 'Courier New', monospace`;

const K_CUSTOM = 'impSkins.custom';
const K_ACTIVE = 'impSkins.active';
const K_PREV_THEME = 'impSkins.prevTheme';
const K_RETRO_BACKUP = 'impSkins.retroBackup';

const RETRO_KEYS = [
  'editor.fontFamily', 'editor.fontSize', 'editor.lineHeight', 'editor.fontLigatures',
  'editor.cursorStyle', 'editor.cursorSmoothCaretAnimation', 'editor.minimap.renderCharacters',
  'terminal.integrated.fontFamily', 'terminal.integrated.fontSize', 'terminal.integrated.cursorStyle',
  'chat.fontFamily', 'chat.fontSize', 'chat.editor.fontFamily', 'chat.editor.fontSize',
];
const RETRO_SIZES = [11, 13, 14, 16, 22];

function retroValues(size) {
  return {
    'editor.fontFamily': FONT_FAMILY,
    'editor.fontSize': size,
    'editor.lineHeight': 1.7,
    'editor.fontLigatures': false,
    'editor.cursorStyle': 'block',
    'editor.cursorSmoothCaretAnimation': 'off',
    'editor.minimap.renderCharacters': false,
    'terminal.integrated.fontFamily': FONT_FAMILY,
    'terminal.integrated.fontSize': size,
    'terminal.integrated.cursorStyle': 'block',
    // Ventanas de chat (Claude Code, Copilot): texto y bloques de código.
    'chat.fontFamily': FONT_FAMILY,
    'chat.fontSize': size,
    'chat.editor.fontFamily': FONT_FAMILY,
    'chat.editor.fontSize': size,
  };
}

const cfg = () => vscode.workspace.getConfiguration();

function fontDirs() {
  const home = os.homedir();
  if (process.platform === 'win32') {
    const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    const userFonts = path.join(local, 'Microsoft', 'Windows', 'Fonts');
    return { dest: userFonts, check: [userFonts, path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')] };
  }
  if (process.platform === 'darwin') {
    const userFonts = path.join(home, 'Library', 'Fonts');
    return { dest: userFonts, check: [userFonts, '/Library/Fonts'] };
  }
  const userFonts = path.join(home, '.local', 'share', 'fonts');
  return { dest: userFonts, check: [userFonts, path.join(home, '.fonts'), '/usr/share/fonts', '/usr/local/share/fonts'] };
}
const fontInstalled = () => fontDirs().check.some(d => fs.existsSync(path.join(d, FONT_FILE)));

function run(cmd, args) {
  return new Promise((resolve, reject) => execFile(cmd, args, { windowsHide: true }, err => (err ? reject(err) : resolve())));
}

const slug = s => (s || 'skin').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'skin';

class ImpSkins {
  constructor(ctx) {
    this.ctx = ctx;
    this.view = undefined;
    this.gallery = [];
    this.galleryStatus = '';
  }

  // ---------- datos ----------
  custom() { return this.ctx.globalState.get(K_CUSTOM, []); }
  async setCustom(list) { await this.ctx.globalState.update(K_CUSTOM, list); }
  allSkins() {
    return [
      ...S.PRESETS.map(p => ({ ...p, builtin: true })),
      ...this.custom().map(c => ({ ...c, builtin: false })),
    ];
  }
  find(id) { return this.allSkins().find(s => s.id === id); }

  activeId() {
    const theme = cfg().get('workbench.colorTheme');
    if (theme === S.UNIDAD06) return 'unidad06';
    if (theme === S.BASE_DARK || theme === S.BASE_LIGHT) return this.ctx.globalState.get(K_ACTIVE) || null;
    return null;
  }

  isRetro() { return String(cfg().get('editor.fontFamily') || '').includes(FONT_NAME); }
  retroSize() {
    const n = Number(cfg().get('impSkins.retroFontSize'));
    return RETRO_SIZES.includes(n) ? n : 11;
  }

  state() {
    return {
      type: 'state',
      roles: S.ROLES,
      skins: this.allSkins().map(s => ({
        id: s.id, name: s.name, author: s.author, dark: s.dark, palette: s.palette, builtin: s.builtin,
      })),
      activeId: this.activeId(),
      retro: this.isRetro(),
      retroSize: this.retroSize(),
      retroSizes: RETRO_SIZES,
      fontInstalled: fontInstalled(),
      galleryUrl: String(cfg().get('impSkins.galleryUrl') || '').trim(),
      gallery: this.gallery,
      galleryStatus: this.galleryStatus,
    };
  }
  post() { if (this.view) this.view.webview.postMessage(this.state()); }

  // ---------- aplicar skins ----------
  async rememberPrevTheme() {
    const current = cfg().get('workbench.colorTheme');
    if (S.OUR_THEMES.includes(current)) return;
    await this.ctx.globalState.update(K_PREV_THEME, { value: cfg().inspect('workbench.colorTheme').globalValue });
  }

  async writeScoped(key, scope, value) {
    const cur = Object.assign({}, cfg().inspect(key).globalValue || {});
    delete cur[`[${S.BASE_DARK}]`];
    delete cur[`[${S.BASE_LIGHT}]`];
    if (value) cur[`[${scope}]`] = value;
    await cfg().update(key, Object.keys(cur).length ? cur : undefined, G);
  }

  async clearScoped() {
    await this.writeScoped('workbench.colorCustomizations', null, null);
    await this.writeScoped('editor.tokenColorCustomizations', null, null);
  }

  // Una skin sin id (vista previa de una skin sin guardar) no queda marcada como activa.
  async apply(skin) {
    await this.rememberPrevTheme();
    if (skin.themeLabel) {
      await this.clearScoped();
      await cfg().update('workbench.colorTheme', skin.themeLabel, G);
    } else {
      const base = skin.dark ? S.BASE_DARK : S.BASE_LIGHT;
      const theme = S.buildTheme(base, skin.palette, skin.dark);
      await this.writeScoped('workbench.colorCustomizations', base, theme.colors);
      await this.writeScoped('editor.tokenColorCustomizations', base, { textMateRules: theme.tokenColors });
      await cfg().update('workbench.colorTheme', base, G);
    }
    await this.ctx.globalState.update(K_ACTIVE, skin.id || null);
    this.post();
  }

  async restore() {
    const prev = this.ctx.globalState.get(K_PREV_THEME);
    await this.clearScoped();
    await cfg().update('workbench.colorTheme', prev ? prev.value : undefined, G);
    await this.ctx.globalState.update(K_ACTIVE, null);
    this.post();
    vscode.window.setStatusBarMessage('IMP SKINS: volviste a tu tema anterior', 4000);
  }

  // ---------- modo retro (fuente pixel + cursor de bloque) ----------
  async setRetro(on, size) {
    const gs = this.ctx.globalState;
    if (on) {
      const sz = RETRO_SIZES.includes(size) ? size : this.retroSize();
      if (!gs.get(K_RETRO_BACKUP)) {
        const backup = {};
        for (const k of RETRO_KEYS) {
          const v = cfg().inspect(k).globalValue;
          if (v !== undefined && !String(v).includes(FONT_NAME)) backup[k] = v;
        }
        await gs.update(K_RETRO_BACKUP, backup);
      }
      const vals = retroValues(sz);
      for (const k of RETRO_KEYS) await cfg().update(k, vals[k], G);
      await cfg().update('impSkins.retroFontSize', sz, G);
      if (!fontInstalled()) {
        const pick = await vscode.window.showInformationMessage(
          'Modo retro activado, pero falta instalar la fuente pixel.', 'Instalar fuente');
        if (pick) await this.installFont();
      }
    } else {
      const backup = gs.get(K_RETRO_BACKUP) || {};
      for (const k of RETRO_KEYS) await cfg().update(k, Object.prototype.hasOwnProperty.call(backup, k) ? backup[k] : undefined, G);
      await gs.update(K_RETRO_BACKUP, undefined);
    }
    this.post();
  }

  async installFont() {
    const src = path.join(this.ctx.extensionPath, 'fonts', FONT_FILE);
    const { dest } = fontDirs();
    const target = path.join(dest, FONT_FILE);
    try {
      await fs.promises.mkdir(dest, { recursive: true });
      if (!fs.existsSync(target)) await fs.promises.copyFile(src, target);
      if (process.platform === 'win32') {
        await run('reg', ['add', 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts',
          '/v', 'Departure Mono Regular (OpenType)', '/t', 'REG_SZ', '/d', target, '/f']);
      } else if (process.platform === 'linux') {
        await run('fc-cache', ['-f']).catch(() => undefined);
      }
      vscode.window.showInformationMessage(
        'Fuente pixel instalada. Cierra VS Code por completo y vuelve a abrirlo para que el editor la use.');
    } catch (e) {
      const pick = await vscode.window.showErrorMessage(
        `No se pudo instalar la fuente automáticamente (${e.message}). Puedes abrirla e instalarla a mano.`, 'Abrir fuente');
      if (pick) await vscode.env.openExternal(vscode.Uri.file(src));
    }
    this.post();
  }

  // ---------- compartir ----------
  async addSkin(clean) {
    const list = this.custom();
    const names = new Set(this.allSkins().map(s => s.name.toLowerCase()));
    let name = clean.name, n = 2;
    while (names.has(name.toLowerCase())) name = `${clean.name} (${n++})`;
    const skin = { ...clean, name, id: 'c-' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex') };
    list.push(skin);
    await this.setCustom(list);
    return skin;
  }

  async importFlow() {
    const how = await vscode.window.showQuickPick([
      { label: '$(clippy) Pegar código', description: 'el texto IMP1.… que te mandó un amigo', id: 'code' },
      { label: '$(file) Abrir archivo', description: 'un archivo .impskin.json', id: 'file' },
    ], { title: 'Importar skin' });
    if (!how) return;
    let clean;
    if (how.id === 'code') {
      const text = await vscode.window.showInputBox({
        title: 'Pega el código de la skin', placeHolder: 'IMP1.eyJwaXhlbFNraW4iOjEs…', ignoreFocusOut: true,
      });
      if (!text) return;
      clean = S.decodeSkin(text);
    } else {
      const uris = await vscode.window.showOpenDialog({
        canSelectMany: false, title: 'Abrir skin', filters: { 'IMP SKIN': ['json'] },
      });
      if (!uris || !uris[0]) return;
      const stat = await vscode.workspace.fs.stat(uris[0]);
      if (stat.size > 64 * 1024) throw new Error('El archivo es demasiado grande para ser una skin.');
      const bytes = await vscode.workspace.fs.readFile(uris[0]);
      clean = S.decodeSkin(Buffer.from(bytes).toString('utf8'));
    }
    const skin = await this.addSkin(clean);
    this.post();
    const pick = await vscode.window.showInformationMessage(`Skin "${skin.name}" agregada.`, 'Aplicar ahora');
    if (pick) await this.apply(skin);
  }

  async exportCode(skin) {
    await vscode.env.clipboard.writeText(S.encodeSkin(skin));
    vscode.window.showInformationMessage(`Código de "${skin.name}" copiado. Pégalo en un chat para compartirlo.`);
  }

  async exportFile(skin) {
    const base = vscode.workspace.workspaceFolders ? vscode.workspace.workspaceFolders[0].uri : vscode.Uri.file(os.homedir());
    const uri = await vscode.window.showSaveDialog({
      defaultUri: vscode.Uri.joinPath(base, `${slug(skin.name)}.impskin.json`),
      filters: { 'IMP SKIN': ['json'] }, title: 'Guardar skin',
    });
    if (!uri) return;
    await vscode.workspace.fs.writeFile(uri, Buffer.from(JSON.stringify(S.toShareable(skin), null, 2) + '\n', 'utf8'));
    vscode.window.showInformationMessage(`Skin guardada en ${uri.fsPath}`);
  }

  async loadGallery() {
    const url = String(cfg().get('impSkins.galleryUrl') || '').trim();
    if (!/^https:\/\//i.test(url)) {
      this.galleryStatus = 'La dirección de la galería debe empezar con https://';
      return this.post();
    }
    this.galleryStatus = 'Cargando…';
    this.post();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 10000);
    try {
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      if (text.length > 1000000) throw new Error('el archivo es demasiado grande');
      const data = JSON.parse(text);
      const arr = Array.isArray(data) ? data : (data && Array.isArray(data.skins) ? data.skins : []);
      this.gallery = [];
      for (const raw of arr.slice(0, 200)) {
        try { this.gallery.push(S.sanitizeSkin(raw)); } catch { /* se ignora la skin inválida */ }
      }
      this.galleryStatus = this.gallery.length ? `${this.gallery.length} skins en la galería` : 'La galería no tiene skins válidas';
    } catch (e) {
      this.gallery = [];
      this.galleryStatus = 'No se pudo cargar la galería: ' + (e.name === 'AbortError' ? 'tardó demasiado' : e.message);
    } finally {
      clearTimeout(timer);
    }
    this.post();
  }

  // ---------- mensajes del panel ----------
  async onMessage(m) {
    if (!m || typeof m.type !== 'string') return;
    const skin = typeof m.id === 'string' ? this.find(m.id) : undefined;
    switch (m.type) {
      case 'ready': return this.post();
      case 'apply': return skin && this.apply(skin);
      case 'preview': {
        const clean = S.sanitizeSkin(m.skin);
        await this.apply(clean);
        vscode.window.setStatusBarMessage(`IMP SKINS: probando "${clean.name}" (aún sin guardar)`, 5000);
        return;
      }
      case 'save': {
        const clean = S.sanitizeSkin(m.skin);
        const list = this.custom();
        const idx = typeof m.skin.id === 'string' ? list.findIndex(x => x.id === m.skin.id) : -1;
        let saved;
        if (idx >= 0) { saved = { ...clean, id: list[idx].id }; list[idx] = saved; await this.setCustom(list); }
        else saved = await this.addSkin(clean);
        await this.apply(saved);
        vscode.window.setStatusBarMessage(`IMP SKINS: "${saved.name}" guardada`, 4000);
        return;
      }
      case 'delete': {
        if (!skin || skin.builtin) return;
        const ok = await vscode.window.showWarningMessage(`¿Borrar la skin "${skin.name}"?`, { modal: true }, 'Borrar');
        if (ok !== 'Borrar') return;
        const wasActive = this.activeId() === skin.id;
        await this.setCustom(this.custom().filter(x => x.id !== skin.id));
        if (wasActive) await this.restore(); else this.post();
        return;
      }
      case 'exportCode': return skin && this.exportCode(skin);
      case 'exportFile': return skin && this.exportFile(skin);
      case 'import': return this.importFlow();
      case 'restore': return this.restore();
      case 'installFont': return this.installFont();
      case 'retro': return this.setRetro(!!m.on, Number(m.size));
      case 'gallery': return this.loadGallery();
      case 'addGallery': {
        const g = this.gallery[Number(m.index)];
        if (!g) return;
        const added = await this.addSkin(g);
        this.post();
        vscode.window.setStatusBarMessage(`IMP SKINS: "${added.name}" agregada a tus skins`, 4000);
        return;
      }
      case 'galleryConfig':
        return vscode.commands.executeCommand('workbench.action.openSettings', 'impSkins.galleryUrl');
    }
  }

  // ---------- webview ----------
  resolveWebviewView(view) {
    this.view = view;
    const media = vscode.Uri.joinPath(this.ctx.extensionUri, 'media');
    const fonts = vscode.Uri.joinPath(this.ctx.extensionUri, 'fonts');
    view.webview.options = { enableScripts: true, localResourceRoots: [media, fonts] };
    view.webview.html = this.html(view.webview, media, fonts);
    view.webview.onDidReceiveMessage(m => {
      this.onMessage(m).catch(e => {
        vscode.window.showErrorMessage('IMP SKINS: ' + (e && e.message ? e.message : String(e)));
        this.post();
      });
    });
    view.onDidChangeVisibility(() => { if (view.visible) this.post(); });
    view.onDidDispose(() => { if (this.view === view) this.view = undefined; });
  }

  html(webview, media, fonts) {
    const nonce = crypto.randomBytes(16).toString('base64');
    const css = webview.asWebviewUri(vscode.Uri.joinPath(media, 'panel.css'));
    const js = webview.asWebviewUri(vscode.Uri.joinPath(media, 'panel.js'));
    const lamp = webview.asWebviewUri(vscode.Uri.joinPath(media, 'lampara.js'));
    const font = webview.asWebviewUri(vscode.Uri.joinPath(fonts, 'DepartureMono-Regular.woff2'));
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource} 'nonce-${nonce}'`,
      `font-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} data:`,
      `script-src 'nonce-${nonce}'`,
    ].join('; ');
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style nonce="${nonce}">@font-face { font-family: 'PX'; src: url('${font}') format('woff2'); }</style>
<link rel="stylesheet" href="${css}">
<title>IMP SKINS</title>
</head>
<body>
<div id="app"></div>
<script nonce="${nonce}" src="${lamp}"></script>
<script nonce="${nonce}" src="${js}"></script>
</body>
</html>`;
  }
}

function activate(ctx) {
  const app = new ImpSkins(ctx);
  ctx.subscriptions.push(
    vscode.window.registerWebviewViewProvider('impSkins.gallery', app),
    vscode.commands.registerCommand('impSkins.import', () => app.importFlow().catch(e => vscode.window.showErrorMessage('IMP SKINS: ' + e.message))),
    vscode.commands.registerCommand('impSkins.restore', () => app.restore()),
    vscode.commands.registerCommand('impSkins.installFont', () => app.installFont()),
    vscode.commands.registerCommand('impSkins.toggleRetro', () => app.setRetro(!app.isRetro(), app.retroSize())),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('workbench.colorTheme') || e.affectsConfiguration('editor.fontFamily') ||
          e.affectsConfiguration('impSkins')) app.post();
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
