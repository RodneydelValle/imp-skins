// Panel lateral de IMP SKINS. Todo el contenido se arma con nodos del DOM y
// textContent: los nombres de skins de otras personas nunca se insertan como HTML.
(function () {
  const vscode = acquireVsCodeApi();
  const HEX = /^#[0-9a-fA-F]{6}$/;
  let S = null;
  let draft = (vscode.getState() || {}).draft || null;

  const send = (type, data) => vscode.postMessage(Object.assign({ type }, data || {}));
  const saveDraft = () => vscode.setState({ draft });

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style') Object.assign(el.style, v);
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }
  const btn = (label, onclick, cls, title) => h('button', { class: 'px-btn ' + (cls || ''), onclick, title }, label);
  const section = (title, ...kids) => h('section', { class: 'sec' }, h('h2', null, '▸ ' + title), kids);

  function swatches(p) {
    return h('div', { class: 'swatches' },
      ['bg', 'primary', 'accent', 'keyword', 'func', 'string', 'number'].map(k =>
        h('span', { class: 'sw', title: k, style: { background: p[k] } })));
  }

  // ---------- mini vista previa del código con la paleta ----------
  function preview(p) {
    const t = (txt, color) => h('span', { style: { color } }, txt);
    const ln = (n, ...parts) => h('div', { class: 'pv-line' }, h('span', { class: 'pv-n', style: { color: p.muted } }, String(n)), parts);
    return h('div', { class: 'pv', style: { background: p.bg, color: p.text, borderColor: p.primary } },
      h('div', { class: 'pv-tabs', style: { background: p.bgDeep } },
        h('span', { class: 'pv-tab', style: { background: p.bg, color: p.text, borderTopColor: p.accent } }, 'momia.js')),
      ln(1, t('function ', p.keyword), t('saltar', p.func), t('(alto) {', p.text)),
      ln(2, t('  // ¡a la pirámide!', p.muted)),
      ln(3, t('  const ', p.keyword), t('vidas', p.text), t(' = ', p.text), t('3', p.number), t(';', p.text)),
      ln(4, t('  return ', p.keyword), t('"¡SALTO!"', p.string), t(';', p.text)),
      ln(5, t('}', p.text), h('span', { class: 'pv-cursor', style: { background: p.accent } }, ' ')),
      h('div', { class: 'pv-status', style: { background: p.accent, color: readableOn(p.accent, p) } }, '■ LISTO  ▲ 0  ✖ 0'));
  }

  function lum(hex) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function readableOn(bg, p) {
    const light = lum(p.text) > lum(p.bgDeep) ? p.text : p.bgDeep;
    const dark = light === p.text ? p.bgDeep : p.text;
    return lum(bg) > 0.3 ? dark : light;
  }

  // ---------- secciones ----------
  function skinCard(s) {
    const active = S.activeId === s.id;
    return h('div', { class: 'card' + (active ? ' active' : '') },
      h('div', { class: 'card-top' },
        swatches(s.palette),
        active ? h('span', { class: 'tag on' }, '▶ ACTIVA') : null),
      h('div', { class: 'card-name' }, s.name),
      h('div', { class: 'card-meta' },
        (s.author ? 'por ' + s.author : 'sin autor') + ' · ' + (s.dark ? 'oscura' : 'clara') + (s.builtin ? ' · ★ incluida' : '')),
      h('div', { class: 'row' },
        btn(active ? 'APLICADA' : 'APLICAR', () => send('apply', { id: s.id }), active ? 'sec' : ''),
        btn('CÓDIGO', () => send('exportCode', { id: s.id }), 'sec', 'Copiar un código para pegarlo en un chat'),
        btn('ARCHIVO', () => send('exportFile', { id: s.id }), 'sec', 'Guardar la skin como archivo .impskin.json'),
        s.builtin
          ? btn('DUPLICAR', () => openEditor(s, true), 'sec', 'Crear una copia editable')
          : btn('EDITAR', () => openEditor(s, false), 'sec'),
        s.builtin ? null : btn('BORRAR', () => send('delete', { id: s.id }), 'danger')));
  }

  function openEditor(s, copy) {
    draft = {
      id: copy || !s ? undefined : s.id,
      name: s ? (copy ? s.name + ' (mía)' : s.name) : 'Mi skin',
      author: s && !copy ? s.author : '',
      dark: s ? s.dark : true,
      palette: Object.assign({}, (s || S.skins[0]).palette),
    };
    saveDraft();
    render();
    const ed = document.getElementById('editor');
    if (ed) ed.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function editor() {
    const pvBox = h('div', null, preview(draft.palette));
    const refreshPreview = () => { pvBox.replaceChildren(preview(draft.palette)); saveDraft(); };

    const colorRow = role => {
      const color = h('input', { type: 'color', value: draft.palette[role.key] });
      const text = h('input', { type: 'text', class: 'hex', value: draft.palette[role.key], maxlength: 7, spellcheck: 'false' });
      color.addEventListener('input', () => { draft.palette[role.key] = color.value; text.value = color.value; refreshPreview(); });
      text.addEventListener('input', () => {
        const v = text.value.trim();
        if (HEX.test(v)) { draft.palette[role.key] = v.toLowerCase(); color.value = v.toLowerCase(); text.classList.remove('bad'); refreshPreview(); }
        else text.classList.add('bad');
      });
      return h('label', { class: 'color-row' }, h('span', null, role.label), color, text);
    };

    const name = h('input', { type: 'text', value: draft.name, maxlength: 40 });
    name.addEventListener('input', () => { draft.name = name.value; saveDraft(); });
    const author = h('input', { type: 'text', value: draft.author, maxlength: 40, placeholder: 'tu nombre o apodo' });
    author.addEventListener('input', () => { draft.author = author.value; saveDraft(); });
    const mode = h('div', { class: 'row' },
      btn('OSCURA', () => { draft.dark = true; saveDraft(); render(); }, draft.dark ? '' : 'sec'),
      btn('CLARA', () => { draft.dark = false; saveDraft(); render(); }, draft.dark ? 'sec' : ''));

    return h('section', { class: 'sec editor', id: 'editor' },
      h('h2', null, draft.id ? '▸ EDITAR SKIN' : '▸ NUEVA SKIN'),
      h('label', { class: 'field' }, h('span', null, 'Nombre'), name),
      h('label', { class: 'field' }, h('span', null, 'Autor'), author),
      h('div', { class: 'field' }, h('span', null, 'Tipo'), mode),
      pvBox,
      h('div', { class: 'colors' }, S.roles.map(colorRow)),
      h('div', { class: 'row' },
        btn('PROBAR', () => send('preview', { skin: draft }), 'sec', 'Aplicarla sin guardar'),
        btn('GUARDAR', () => { send('save', { skin: draft }); draft = null; saveDraft(); render(); }),
        btn('CANCELAR', () => { draft = null; saveDraft(); render(); }, 'sec')));
  }

  // ---------- lámpara de agua para el tamaño de la letra ----------
  // Se crea una sola vez: render() rehace el panel entero y la animación no debe reiniciarse.
  let lampara = null;
  let tamElegido = null;   // el tamaño que muestra la lámpara (si el modo retro está apagado, aún no se guarda)
  let tamEtiqueta = null;
  let tamEnvio = 0;        // con las flechas: espera breve antes de aplicar, para no reescribir los ajustes en cada paso
  let tamEsperado = null;  // tamaño enviado que la extensión todavía no confirma
  let renderPendiente = false;
  const tamTexto = n => n + ' px' + (n % 11 === 0 ? ' · pixel perfecto' : '');

  function enviarTam() {
    clearTimeout(tamEnvio);
    tamEnvio = 0;
    if (!S.retro || tamElegido === S.retroSize) return;
    tamEsperado = tamElegido;
    send('retro', { on: true, size: tamElegido });
  }

  function aHex(c) {
    let m = /^#([0-9a-f]{3})$/i.exec(c);
    if (m) return '#' + m[1].split('').map(x => x + x).join('');
    m = /^#([0-9a-f]{6})/i.exec(c);
    if (m) return '#' + m[1];
    m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/i.exec(c);
    if (m) return '#' + [m[1], m[2], m[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('');
    return null;
  }
  // Colores de la skin activa; con un tema que no es de IMP SKINS, los de VS Code.
  function paletaActual() {
    const activa = S.skins.find(s => s.id === S.activeId);
    if (activa) return activa.palette;
    const base = (S.skins[0] || {}).palette || {};
    const css = getComputedStyle(document.documentElement);
    const leer = (v, def) => aHex(css.getPropertyValue(v).trim()) || def;
    return Object.assign({}, base, {
      bg: leer('--vscode-sideBar-background', base.bg),
      bgDeep: leer('--vscode-activityBar-background', base.bgDeep),
      primary: leer('--vscode-button-background', base.primary),
      accent: leer('--vscode-focusBorder', base.accent),
      text: leer('--vscode-foreground', base.text),
      muted: leer('--vscode-descriptionForeground', base.muted),
    });
  }

  function lamparaTamano() {
    const sizes = S.retroSizes;
    const niveles = sizes.map((_, i) => (i + 1) / sizes.length);   // 11 px ya lleva agua: nunca queda vacía
    const nivelDe = n => niveles[Math.max(0, sizes.indexOf(n))];
    if (!S.retro) tamEsperado = null;
    if (tamElegido == null) tamElegido = S.retroSize;
    else if (S.retro && !tamEnvio) {
      // Mientras la extensión no confirme el tamaño enviado, no se hace caso a un estado con el tamaño viejo.
      if (tamEsperado == null || S.retroSize === tamEsperado) { tamEsperado = null; tamElegido = S.retroSize; }
    }
    if (!lampara) {
      lampara = ImpLampara.crear({
        paleta: paletaActual(),
        nivel: nivelDe(tamElegido),
        niveles,
        alCambiar: n => {
          tamElegido = sizes[niveles.indexOf(n)];
          if (tamEtiqueta) tamEtiqueta.textContent = tamTexto(tamElegido);
          if (lampara.arrastrando || !S.retro) return;   // al arrastrar se aplica al soltar
          clearTimeout(tamEnvio);
          tamEnvio = setTimeout(enviarTam, 400);
        },
        alSoltar: () => {
          enviarTam();
          if (renderPendiente) { renderPendiente = false; render(); }
        },
      });
      lampara.el.setAttribute('aria-label', 'Tamaño de la letra pixel');
      lampara.el.title = 'Arrastra el agua o usa las flechas';
    } else {
      lampara.ponerPaleta(paletaActual());
      if (!tamEnvio) lampara.ponerNivel(nivelDe(tamElegido));
    }
    return lampara.el;
  }

  function retro() {
    const lamp = lamparaTamano();
    return section('MODO RETRO',
      h('p', { class: 'hint' }, 'Fuente pixel en el editor, la terminal y las ventanas de chat (como Claude), cursor de bloque y minimapa en bloques.'),
      h('p', { class: 'status' }, 'Fuente pixel: ', S.fontInstalled ? h('b', { class: 'ok' }, 'instalada ✔') : h('b', { class: 'warn' }, 'no instalada')),
      h('div', { class: 'field-size' }, h('span', null, 'Tamaño'), (tamEtiqueta = h('b', null, tamTexto(tamElegido)))),
      h('div', { class: 'lamp-wrap' }, lamp),
      h('div', { class: 'row' },
        S.retro
          ? btn('DESACTIVAR', () => send('retro', { on: false }), 'sec')
          : btn('ACTIVAR', () => send('retro', { on: true, size: tamElegido })),
        S.fontInstalled ? null : btn('INSTALAR FUENTE', () => send('installFont'), 'sec')));
  }

  function gallery() {
    if (!S.galleryUrl) {
      return section('GALERÍA ONLINE',
        h('p', { class: 'hint' }, 'Si alguien de tu grupo publica una galería (un archivo JSON en GitHub, por ejemplo), pega aquí su dirección y verás todas sus skins.'),
        h('div', { class: 'row' }, btn('CONFIGURAR', () => send('galleryConfig'), 'sec')));
    }
    return section('GALERÍA ONLINE',
      h('div', { class: 'row' },
        btn('CARGAR GALERÍA', () => send('gallery')),
        btn('CAMBIAR URL', () => send('galleryConfig'), 'sec')),
      S.galleryStatus ? h('p', { class: 'status' }, S.galleryStatus) : null,
      S.gallery.map((g, i) => h('div', { class: 'card' },
        swatches(g.palette),
        h('div', { class: 'card-name' }, g.name),
        h('div', { class: 'card-meta' }, (g.author ? 'por ' + g.author : 'sin autor') + ' · ' + (g.dark ? 'oscura' : 'clara')),
        h('div', { class: 'row' }, btn('AGREGAR', () => send('addGallery', { index: i }))))));
  }

  function render() {
    const app = document.getElementById('app');
    if (!S) { app.replaceChildren(h('p', { class: 'hint' }, 'Cargando…')); return; }
    // Rehacer el panel a mitad de un arrastre le quitaría la lámpara al mouse: se espera a que suelte.
    if (lampara && lampara.arrastrando) { renderPendiente = true; return; }
    const lamparaConFoco = lampara && document.activeElement === lampara.el;
    const scroll = window.scrollY;
    app.replaceChildren(...[
      h('header', null,
        h('h1', null, 'IMP SKINS', h('span', { class: 'blink' }, '_')),
        h('p', { class: 'sub' }, 'Skins 8-bit para VS Code. Crea las tuyas y compártelas.')),
      section('MIS SKINS', S.skins.map(skinCard),
        h('div', { class: 'row' },
          btn('+ NUEVA SKIN', () => openEditor(null, false)),
          btn('IMPORTAR', () => send('import'), 'sec', 'Pegar un código o abrir un archivo de un amigo'),
          btn('MI TEMA ANTERIOR', () => send('restore'), 'sec', 'Volver al tema que tenías antes'))),
      draft ? editor() : null,
      retro(),
      gallery(),
      h('footer', null, 'Comparte con CÓDIGO (para el chat) o ARCHIVO. Tus amigos usan IMPORTAR.'),
    ].filter(Boolean));
    window.scrollTo(0, scroll);
    if (lamparaConFoco) lampara.el.focus({ preventScroll: true });
  }

  window.addEventListener('message', e => {
    const m = e.data;
    if (m && m.type === 'state') {
      S = m;
      if (draft && (!draft.palette || typeof draft.palette !== 'object')) draft = null;
      render();
    }
  });

  render();
  send('ready');
})();
