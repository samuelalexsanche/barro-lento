// Barro Lento. Sin librerías.
// Para conectar WhatsApp: escribe el número real con lada de país, por ejemplo '5233XXXXXXXX'.
const WHATSAPP = '';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
if (!quieto) document.documentElement.classList.add('mov');
const pesos = n => '$' + n.toLocaleString('es-MX');

/* ---------- Clases: la portada y los horarios comparten la elección ---------- */
const CLASES = {
  modelado: ['modelado a mano', '$550 por persona'],
  torno: ['torno', '$750 por persona'],
  pareja: ['cita en pareja', '$1,400 por pareja'],
  curso: ['curso mensual', '$2,200 al mes'],
};
let turno = null, claseVista = 'modelado';

// En la portada se puede quitar la elección; en "Aparta tu lugar" siempre hay una clase abierta.
function elegirClase(clase, enPortada = clase) {
  $$('.portada .pieza').forEach(b => b.setAttribute('aria-pressed', b.dataset.clase === enPortada));
  $$('.ficha').forEach(f => f.classList.toggle('activa', f.dataset.ficha === (enPortada || 'inicio')));
  if (!clase) return;
  claseVista = clase;
  $$('.clase').forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === clase));
  $$('.dias').forEach(d => d.classList.toggle('vista', d.dataset.dias === clase));
  $('.horarios').classList.toggle('es-curso', clase === 'curso');
  if (!turno || turno.dataset.clase !== clase) {
    const unicos = $$('.turno').filter(t => t.dataset.clase === clase);
    elegirTurno(unicos.length === 1 ? unicos[0] : null);     // si solo hay un día, ya queda elegido
  }
}
function elegirTurno(t) {
  turno = t;
  $$('.turno').forEach(b => b.setAttribute('aria-pressed', b === t));
  const p = $('.resumen');
  if (!t) { p.textContent = 'Primero elige un día.'; return; }
  const [nombre, precio] = CLASES[t.dataset.clase];
  p.textContent = `${nombre[0].toUpperCase() + nombre.slice(1)}, ${t.dataset.dia} de ${t.dataset.hora}. ${precio}.`;
}
$$('.portada .pieza').forEach(b => b.addEventListener('click', () =>
  elegirClase(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.clase)));
$$('.clase').forEach(b => b.addEventListener('click', () => elegirClase(b.dataset.filtro)));
$$('.turno').forEach(b => b.addEventListener('click', () => elegirTurno(b)));
elegirClase('modelado', null);

/* ---------- Mensaje de WhatsApp ---------- */
const dialogo = $('.mensaje');
function mandar(texto) {
  if (WHATSAPP) { window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener'); return; }
  $('.burbuja').textContent = texto;
  $('[data-copiar]').textContent = 'Copiar mensaje';
  dialogo.showModal();
}
$$('[data-pedir]').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.pedir;
  if (turno && (!v || v === 'seleccion' || v === turno.dataset.clase)) {
    const d = turno.dataset;
    return mandar(`Hola, quiero pedir mi lugar en ${CLASES[d.clase][0]}, el ${d.dia} de ${d.hora}. ¿Hay cupo?`);
  }
  const marcada = $('.portada .pieza[aria-pressed=true]')?.dataset.clase;
  if (v === 'seleccion') {                                  // falta el día: se lo decimos y lo llevamos ahí
    $('.resumen').textContent = 'Te falta elegir el día.';
    $('.dias.vista .turno').focus({ preventScroll: true });
    return $('.dias.vista').scrollIntoView({ block: 'center' });
  }
  const c = CLASES[v] ? v : marcada;
  if (!c) return $('#horarios').scrollIntoView();           // sin clase elegida, primero a los tres pasos
  mandar(`Hola, quiero pedir mi lugar en ${CLASES[c][0]}. ¿Qué días tienen cupo?`);
}));
$('.cerrar').addEventListener('click', () => dialogo.close());
dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });
$('[data-copiar]').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText($('.burbuja').textContent); e.target.textContent = 'Copiado'; }
  catch { getSelection().selectAllChildren($('.burbuja')); e.target.textContent = 'Selecciónalo y cópialo'; }
});

/* ---------- Las piezas se mecen cuando pasas junto a ellas ---------- */
if (!quieto && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const portada = $('.portada');
  $$('.portada .pieza').forEach(b => {
    let vuelta;
    b.addEventListener('pointerenter', e => {
      const c = $('.cuerpo', b);
      c.style.setProperty('--giro', Math.max(-5, Math.min(5, e.movementX * .5 || 2)) + 'deg');
      clearTimeout(vuelta); vuelta = setTimeout(() => c.style.setProperty('--giro', '0deg'), 170);
    });
  });
  portada.addEventListener('pointermove', e => portada.style.setProperty('--luz-x', (e.clientX / innerWidth - .5) * -36 + 'px'), { passive: true });
}

/* ---------- Repisa tren ---------- */
const tren = $('.tren'), vagones = $$('.vagon', tren);
let alto = 0, total = 0, ventana = 0, pos = 0, vel = 0, pausado = quieto, visible = false, encima = false, agarre = null, cuadro = 0, antes = 0, scrollAntes = 0;
const CRUCERO = 26; // px por segundo

function medir() { alto = vagones[0].offsetHeight; total = alto * vagones.length; ventana = tren.clientHeight; pintar(); }
function pintar() {
  vagones.forEach((v, i) => {
    let y = ((i * alto - pos) % total + total) % total;
    if (y > total - alto) y -= total;
    v.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
    v.style.visibility = y > ventana || y < -alto ? 'hidden' : '';
    // arriba, la pieza marcada se va y deja su huella en la tabla
    const seVa = y < ventana * .16;
    if (v._va !== seVa) {
      v._va = seVa;
      $$('[data-vuela]', v).forEach(p => p.classList.toggle('ida', seVa && !p.matches(':hover,:focus-visible')));
    }
  });
}
function paso(t) {
  const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t;
  const dy = scrollY - scrollAntes; scrollAntes = scrollY;
  if (!agarre) {
    if (!quieto) vel = Math.max(-1400, Math.min(1400, vel + dy * 1.1));                       // el scroll de la página empuja la repisa
    vel *= Math.exp(-dt * 3.2);
    pos += (vel + (pausado || encima ? 0 : CRUCERO)) * dt;
  }
  pintar();
  cuadro = visible ? requestAnimationFrame(paso) : 0;
}
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible && !cuadro) { antes = performance.now(); scrollAntes = scrollY; cuadro = requestAnimationFrame(paso); }
}).observe(tren);
new ResizeObserver(medir).observe(tren);
medir();

let arrastro = false;
tren.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' || e.button) return;    // en el teléfono el dedo mueve la página y la página mueve la repisa
  agarre = { y: e.clientY, pos, t: e.timeStamp, ult: e.clientY }; arrastro = false; vel = 0;
});
addEventListener('pointermove', e => {
  if (!agarre) return;
  if (!arrastro && Math.abs(e.clientY - agarre.y) > 5) { arrastro = true; tren.classList.add('agarrado'); }
  if (!arrastro) return;
  pos = agarre.pos - (e.clientY - agarre.y);
  const dt = (e.timeStamp - agarre.t) / 1000;
  if (dt > 0) vel = vel * .6 + (-(e.clientY - agarre.ult) / dt) * .4;
  agarre.ult = e.clientY; agarre.t = e.timeStamp;
}, { passive: true });
const soltar = () => { if (agarre) { agarre = null; tren.classList.remove('agarrado'); vel = Math.max(-1800, Math.min(1800, vel)); } };
addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
tren.addEventListener('dragstart', e => e.preventDefault());
tren.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') encima = true; });
tren.addEventListener('pointerleave', () => { encima = false; });
tren.addEventListener('focusin', e => {
  if (!e.target.matches(':focus-visible')) return;
  encima = true; vel = 0; tren.scrollTop = 0;
  const p = e.target; pos = vagones.indexOf(p.closest('.vagon')) * alto - (ventana - alto) / 2; p.classList.remove('ida');
});
tren.addEventListener('focusout', () => { encima = false; });

const botonPausa = $('[data-tren=pausa]');
const rotular = () => { botonPausa.textContent = pausado ? 'Mover sola' : 'Pausar'; botonPausa.setAttribute('aria-pressed', pausado); };
rotular();
botonPausa.addEventListener('click', () => { pausado = !pausado; vel = 0; rotular(); });
const empujar = s => { if (quieto) { pos += s * alto; pintar(); } else vel = s * alto * 3.2; };
$('[data-tren=sube]').addEventListener('click', () => empujar(1));
$('[data-tren=baja]').addEventListener('click', () => empujar(-1));

/* Elegir piezas */
const lista = $('.seleccion ul'), elegidas = new Map();
function pintarLista() {
  const n = elegidas.size, suma = [...elegidas.keys()].reduce((s, p) => s + +p.dataset.precio, 0);
  $('.vacia').hidden = n > 0;
  $('.suma').textContent = n ? `${n} ${n === 1 ? 'pieza' : 'piezas'}, ${pesos(suma)}` : '';
  $('[data-piezas]').hidden = !n;
}
function quitar(p) {
  p.classList.remove('tomada'); p.setAttribute('aria-pressed', 'false');
  elegidas.get(p)?.remove(); elegidas.delete(p); pintarLista();
}
$$('.tren .pieza').forEach(p => p.addEventListener('click', e => {
  if (arrastro && e.detail) return;
  if (elegidas.has(p)) return quitar(p);
  if (p.classList.contains('ida')) return;
  const li = document.createElement('li'), b = document.createElement('button'), im = new Image(), q = document.createElement('i');
  b.type = 'button'; im.src = $('img', p).src; im.alt = ''; q.textContent = 'Quitar';
  b.append(im, p.dataset.nombre + ' ', q); b.addEventListener('click', () => quitar(p)); li.append(b); lista.append(li);
  if (!quieto) li.animate([{ opacity: 0, transform: 'translateY(-18px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.23,1,.32,1)' });
  elegidas.set(p, li); p.classList.add('tomada'); p.setAttribute('aria-pressed', 'true'); pintarLista();
}));
$('[data-piezas]').addEventListener('click', () => {
  const c = {};
  elegidas.forEach((_, p) => { c[p.dataset.nombre.toLowerCase()] = (c[p.dataset.nombre.toLowerCase()] || 0) + 1; });
  mandar(`Hola, me gustaron estas piezas: ${Object.entries(c).map(([n, k]) => `${k} ${k > 1 ? n.replace(/^(\S+)/, w => w === 'tazón' ? 'tazones' : w + 's').replace('chica', 'chicas').replace('grande', 'grandes') : n}`).join(', ')}. ¿Las tienen disponibles?`);
});

/* ---------- Recorrido por el taller ---------- */
$$('.puntos button').forEach(b => b.addEventListener('click', () => {
  $$('.puntos button').forEach(o => o.setAttribute('aria-pressed', o === b));
  const c = $('.camara-mov'), movil = innerWidth <= 760;
  c.style.setProperty('--x', b.dataset.x + '%'); c.style.setProperty('--y', b.dataset.y + '%'); c.style.setProperty('--z', b.dataset.z);
  if (movil) { $('.camara img').style.objectPosition = b.dataset.x + '% 50%'; c.style.setProperty('--z', 1); }
  $('.punto-texto').textContent = b.dataset.t;
}));

/* ---------- La pieza cambia mientras bajas ---------- */
if (!quieto) {
  const sec = $('.proceso'), pasos = $$('.etapas li'), fondos = ['#D6D3CB', '#E7E3DA', '#EDBEA6', '#CDD4B3'];
  let dentro = false;
  const seguir = () => {
    const r = sec.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
    let act = 0;
    const corte = pasos.map(() => [0, 0]);                // recorte arriba y abajo de cada jarrón, en %
    pasos.forEach((li, i) => {
      if (!i) return;
      const ve = Math.max(0, Math.min(1, (p - (i * .27 - .12)) / .16)) * 100;
      if (i === 2) { corte[2][0] = Math.max(corte[2][0], 100 - ve); corte[1][1] = Math.max(corte[1][1], ve); }  // el horno sube
      else { corte[i][1] = Math.max(corte[i][1], 100 - ve); corte[i - 1][0] = Math.max(corte[i - 1][0], ve); }  // el agua y el esmalte bajan
      if (ve > 50) act = i;
    });
    pasos.forEach((li, i) => { const s = $('img', li).style; s.setProperty('--a', corte[i][0].toFixed(1) + '%'); s.setProperty('--b', corte[i][1].toFixed(1) + '%'); });
    pasos.forEach((li, i) => li.classList.toggle('activa', i === act));
    sec.style.setProperty('--fondo', fondos[act]);
    if (dentro) requestAnimationFrame(seguir);
  };
  new IntersectionObserver(([e]) => { const a = dentro; dentro = e.isIntersecting; if (dentro && !a) requestAnimationFrame(seguir); }).observe(sec);
}

/* ---------- Grupos: una taza por persona ---------- */
const rango = $('#personas'), tazas = $('.tazas');
for (let i = 0; i < 20; i++) {
  const im = new Image(213, 185); im.loading = 'lazy'; im.src = 'assets/img/pieza-taza.webp'; im.alt = ''; im.style.setProperty('--n', i % 10); tazas.append(im);
}
const contar = () => { $('.grupos output').textContent = rango.value; [...tazas.children].forEach((t, i) => t.classList.toggle('no', i >= +rango.value)); };
rango.addEventListener('input', contar); contar();
$('[data-grupo]').addEventListener('click', () => mandar(`Hola, quiero cotizar una clase para un grupo de ${rango.value} personas. ¿Qué fechas tienen?`));
