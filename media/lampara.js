// Lámpara de agua con burbujas, en pixel art, que sirve de barra de porcentaje
// o de deslizador. Se dibuja en un <canvas> con los colores de la skin.
//
//   const l = ImpLampara.crear({ paleta, nivel: 0.42, orientacion: 'horizontal', alCambiar: n => ..., alSoltar: n => ... });
//   alCambiar avisa cada paso (arrastre o flechas); alSoltar, una vez al terminar de arrastrar.
//   contenedor.append(l.el);
//   l.ponerNivel(0.8); l.ponerPaleta(otra); l.destruir();
//
// El tubo se piensa como una lámpara de pie: la base con la luz, el agua que llega
// hasta el nivel y las burbujas que suben hasta la superficie y revientan.
// En horizontal la base queda a la izquierda y «subir» es ir hacia la derecha.
(function (global) {
  'use strict';

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
  const clamp01 = n => Math.max(0, Math.min(1, Number(n) || 0));

  const lum = h => { const [r, g, b] = rgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  function colores(p) {
    const claro = lum(p.text) > lum(p.bg) ? p.text : p.bg;   // en skins claras el texto es oscuro
    return {
      cap: p.accent,
      capSombra: mix(p.accent, p.bgDeep, 0.45),
      capBrillo: mix(p.accent, '#ffffff', 0.35),
      luz: mix(p.accent, '#ffffff', 0.55),
      vidrio: mix(p.muted, p.text, 0.25),
      vacio: mix(p.bgDeep, p.primary, 0.12),
      reflejo: mix(mix(p.bgDeep, p.primary, 0.12), p.text, 0.18),
      agua: p.primary,
      aguaHondo: mix(p.primary, p.bgDeep, 0.4),
      aguaClaro: mix(p.primary, p.text, 0.35),
      resplandor: mix(mix(p.primary, claro, 0.35), p.accent, 0.4),
      burbuja: mix(claro, p.primary, 0.15),
      burbujaBrillo: '#ffffff',
    };
  }

  function crear(op) {
    const o = Object.assign({ nivel: 0, orientacion: 'horizontal', escala: 3, grosor: 12, largo: 0 }, op || {});
    const horizontal = o.orientacion !== 'vertical';
    const quieto = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // niveles: si viene una lista (por ejemplo [0.2, 0.4, 1]), el deslizador solo se detiene en esos puntos.
    const niveles = Array.isArray(o.niveles) && o.niveles.length ? o.niveles.map(clamp01).sort((a, b) => a - b) : null;
    const ajustar = n => (niveles ? niveles.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)) : clamp01(n));

    const canvas = document.createElement('canvas');
    canvas.className = 'imp-lampara ' + (horizontal ? 'horizontal' : 'vertical');
    canvas.style.imageRendering = 'pixelated';
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');

    let C = colores(o.paleta);
    let objetivo = clamp01(o.nivel);
    let nivel = quieto ? objetivo : 0;   // el agua sube desde cero la primera vez
    let L = 0;                           // largo del tubo en píxeles de la lámpara
    const T = o.grosor;                  // grosor del tubo, con el vidrio incluido
    let burbujas = [];
    let estallidos = [];
    let reloj = 0;
    let anterior = 0;
    let rafId = 0;
    let vivo = true;
    let arrastrando = false;

    // ---------- tamaño: siempre píxeles enteros ----------
    function medir() {
      const disponible = horizontal ? (canvas.parentElement ? canvas.parentElement.clientWidth : 0) : 0;
      const largo = o.largo || Math.floor((disponible || 180) / o.escala);
      if (largo === L) return;
      L = Math.max(24, largo);
      const w = horizontal ? L : T, h = horizontal ? T : L;
      canvas.width = w; canvas.height = h;
      canvas.style.width = w * o.escala + 'px';
      canvas.style.height = h * o.escala + 'px';
    }

    // Coordenadas del tubo: u a lo largo (0 = base), v a lo ancho (0 = borde de arriba / izquierda).
    function px(u, v, color) {
      if (u < 0 || u >= L || v < 0 || v >= T) return;
      ctx.fillStyle = color;
      if (horizontal) ctx.fillRect(u, v, 1, 1);
      else ctx.fillRect(v, L - 1 - u, 1, 1);
    }

    const BASE = 4;                       // largo de la base (con la luz)
    const TAPA = 2;                       // largo de la tapa del otro extremo
    const interiorIni = BASE, interiorFin = () => L - TAPA - 1;
    const largoInterior = () => interiorFin() - interiorIni + 1;
    const aguaHasta = () => interiorIni + Math.round(nivel * largoInterior()) - 1;

    function nuevaBurbuja(alAzar) {
      const grande = Math.random() < 0.35;
      return {
        u: alAzar ? interiorIni + Math.random() * Math.max(1, aguaHasta() - interiorIni) : interiorIni + 1,
        v: 3 + Math.random() * (T - 6),
        r: grande ? 1 : 0,
        vel: 6 + Math.random() * 10,      // píxeles por segundo
        fase: Math.random() * Math.PI * 2,
      };
    }

    function dibujar() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fin = interiorFin();
      const agua = aguaHasta();
      const t = reloj;

      // base con la luz
      for (let u = 0; u < BASE; u++) {
        for (let v = 0; v < T; v++) {
          const borde = v === 0 || v === T - 1 || u === 0;
          px(u, v, borde ? C.capSombra : v < 3 ? C.capBrillo : C.cap);
        }
      }
      const pulso = quieto ? 0 : Math.sin(t * 2.2) > 0.6;
      for (let v = 4; v < T - 4; v++) px(BASE - 1, v, nivel > 0.01 ? (pulso ? '#ffffff' : C.luz) : C.capSombra);

      // tapa
      for (let u = fin + 1; u < L; u++) {
        for (let v = 1; v < T - 1; v++) px(u, v, v === 1 || v === T - 2 || u === L - 1 ? C.capSombra : C.cap);
      }

      // vidrio: bordes de arriba y abajo
      for (let u = interiorIni; u <= fin; u++) { px(u, 1, C.vidrio); px(u, T - 2, C.vidrio); }
      // marcas de los niveles, por fuera del vidrio
      if (niveles) for (const n of niveles) px(interiorIni + Math.round(n * largoInterior()) - 1, T - 1, C.vidrio);

      // interior: agua hasta el nivel, vacío después
      for (let u = interiorIni; u <= fin; u++) {
        for (let v = 2; v < T - 2; v++) {
          // la superficie se mece un píxel, fila por fila
          const ola = quieto ? 0 : Math.round(Math.sin(t * 3 + v * 0.9) * 0.8);
          const conAgua = nivel > 0.005 && u <= agua + ola;
          if (!conAgua) { px(u, v, v === 3 ? C.reflejo : C.vacio); continue; }
          let c = v >= T - 4 ? C.aguaHondo : C.agua;
          if (u >= agua + ola - 1) c = C.aguaClaro;                      // borde de la superficie
          else if (u < interiorIni + 2 || (u < interiorIni + 4 && (u + v) % 2 === 0)) c = C.resplandor;  // luz de la base, tramada
          else if (v === 3 && (u + Math.floor(t * 4)) % 7 < 3) c = C.aguaClaro;  // brillo que corre
          px(u, v, c);
        }
      }

      // burbujas
      for (const b of burbujas) {
        const meneo = quieto ? 0 : Math.sin(t * 4 + b.fase) * 1.2;
        const u = Math.round(b.u), v = Math.max(2 + b.r, Math.min(T - 3 - b.r, Math.round(b.v + meneo)));
        if (b.r === 0) { px(u, v, C.burbuja); continue; }
        px(u - 1, v, C.burbuja); px(u + 1, v, C.burbuja); px(u, v - 1, C.burbuja); px(u, v + 1, C.burbuja);
        px(u, v - 1, C.burbujaBrillo);
      }
      // estallidos en la superficie
      for (const e of estallidos) {
        const d = e.edad < 0.12 ? 1 : 2;
        px(e.u + d, e.v, C.burbujaBrillo); px(e.u, e.v - d, C.burbuja); px(e.u, e.v + d, C.burbuja);
      }
    }

    function paso(ahora) {
      if (!vivo) return;
      rafId = global.requestAnimationFrame(paso);
      if (ahora - anterior < 1000 / 24) return;      // 24 cuadros por segundo: suficiente y gasta poco
      const dt = anterior ? Math.min(0.1, (ahora - anterior) / 1000) : 0;
      anterior = ahora;
      reloj += dt;
      medir();

      nivel += (objetivo - nivel) * Math.min(1, dt * 4);
      if (Math.abs(objetivo - nivel) < 0.002) nivel = objetivo;

      // cantidad de burbujas según cuánta agua hay
      const meta = Math.round(1 + nivel * largoInterior() / 9);
      if (nivel < 0.03) burbujas = [];
      else while (burbujas.length < meta) burbujas.push(nuevaBurbuja(burbujas.length < meta / 2));
      if (burbujas.length > meta) burbujas.length = meta;

      const tope = aguaHasta() - 1;
      for (const b of burbujas) {
        b.u += b.vel * dt;
        if (b.u >= tope) {
          estallidos.push({ u: tope, v: Math.round(b.v), edad: 0 });
          Object.assign(b, nuevaBurbuja(false));
        }
      }
      estallidos = estallidos.filter(e => (e.edad += dt) < 0.25);
      dibujar();
    }

    // ---------- deslizador: arrastrar o usar las flechas ----------
    function nivelDesde(ev) {
      const r = canvas.getBoundingClientRect();
      const pos = horizontal ? (ev.clientX - r.left) / r.width : 1 - (ev.clientY - r.top) / r.height;
      const u = pos * L;
      return clamp01((u - interiorIni) / largoInterior());
    }
    function cambiar(n) {
      const nuevo = ajustar(n);
      if (nuevo === objetivo) return;
      objetivo = nuevo;
      canvas.setAttribute('aria-valuenow', String(Math.round(objetivo * 100)));
      if (o.alCambiar) o.alCambiar(objetivo);
    }
    function moverUnPaso(dir) {
      if (!niveles) return cambiar(objetivo + dir * 0.05);
      const i = niveles.indexOf(ajustar(objetivo));
      cambiar(niveles[Math.max(0, Math.min(niveles.length - 1, i + dir))]);
    }
    if (o.alCambiar) {
      canvas.tabIndex = 0;
      canvas.setAttribute('role', 'slider');
      canvas.setAttribute('aria-valuemin', '0');
      canvas.setAttribute('aria-valuemax', '100');
      canvas.style.cursor = horizontal ? 'ew-resize' : 'ns-resize';
      canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', ev => {
        if (ev.button !== 0 || arrastrando) return;
        arrastrando = true;
        canvas.setPointerCapture(ev.pointerId);
        cambiar(nivelDesde(ev));
        // Sin botón apretado no se arrastra: si se perdió el «soltar», se termina aquí.
        const mover = e => { if (e.buttons === 0) soltar(); else cambiar(nivelDesde(e)); };
        const soltar = () => {
          if (!arrastrando) return;
          arrastrando = false;
          for (const [tipo, f] of eventos) canvas.removeEventListener(tipo, f);
          if (o.alSoltar) o.alSoltar(objetivo);
        };
        const eventos = [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar], ['lostpointercapture', soltar]];
        for (const [tipo, f] of eventos) canvas.addEventListener(tipo, f);
      });
      canvas.addEventListener('keydown', ev => {
        const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
        if (k) { ev.preventDefault(); moverUnPaso(k); }
      });
    } else {
      canvas.setAttribute('role', 'meter');
    }
    canvas.setAttribute('aria-valuenow', String(Math.round(objetivo * 100)));

    medir();
    rafId = global.requestAnimationFrame(paso);

    return {
      el: canvas,
      ponerNivel(n) { objetivo = clamp01(n); canvas.setAttribute('aria-valuenow', String(Math.round(objetivo * 100))); },
      ponerPaleta(p) { C = colores(p); },
      get nivel() { return objetivo; },
      get arrastrando() { return arrastrando; },
      destruir() { vivo = false; global.cancelAnimationFrame(rafId); },
    };
  }

  global.ImpLampara = { crear };
})(window);
