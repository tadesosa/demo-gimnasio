// Tonel · demo de gimnasio. Datos de ejemplo, todo en el navegador.

const ACTIVIDADES = {
  fuerza:    { nombre: 'Fuerza',      color: '#E8B931', dur: 60, cupo: 12 },
  funcional: { nombre: 'Funcional',   color: '#B44A66', dur: 45, cupo: 12 },
  bici:      { nombre: 'Bici indoor', color: '#5F8FA8', dur: 40, cupo: 14 },
  movilidad: { nombre: 'Movilidad',   color: '#7E9A72', dur: 50, cupo: 12 },
};

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// [hora, actividad, coach]
const LMV = [
  ['07:00', 'funcional', 'Caro'], ['08:15', 'fuerza', 'Nico'], ['10:00', 'movilidad', 'Meli'],
  ['12:30', 'bici', 'Facu'], ['17:00', 'funcional', 'Juli'], ['18:15', 'fuerza', 'Nico'],
  ['19:30', 'bici', 'Facu'], ['20:45', 'funcional', 'Caro'],
];
const MJ = [
  ['07:00', 'fuerza', 'Nico'], ['08:15', 'bici', 'Facu'], ['09:30', 'funcional', 'Juli'],
  ['13:00', 'movilidad', 'Meli'], ['17:30', 'fuerza', 'Juli'], ['18:45', 'funcional', 'Caro'],
  ['20:00', 'movilidad', 'Meli'],
];
const SAB = [['09:00', 'funcional', 'Caro'], ['10:15', 'fuerza', 'Nico'], ['11:30', 'bici', 'Facu']];

const GRILLA = { 1: LMV, 2: MJ, 3: LMV, 4: MJ, 5: LMV, 6: SAB, 0: [] };

// Ocupación de ejemplo, estable por clase (no cambia al recargar)
function ocupados(dia, hora, act) {
  let h = 0;
  for (const ch of `${dia}${hora}${act}`) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  const cupo = ACTIVIDADES[act].cupo;
  return Math.min(cupo, Math.floor(cupo * 0.35) + (h % Math.ceil(cupo * 0.75)));
}

const aMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

function ahoraMendoza() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Mendoza', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const get = (t) => partes.find((p) => p.type === t).value;
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const h = Number(get('hour')) % 24;
  return { dia, min: h * 60 + Number(get('minute')) };
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- pizarra ---------- */
const $now = document.getElementById('board-now');
const $next = document.getElementById('board-next');
const $clock = document.getElementById('clock');
let ultimaPizarra = '';

function proximasDesde(dia, min, cuantas) {
  const res = [];
  for (let d = 0; d < 7 && res.length < cuantas; d++) {
    const dd = (dia + d) % 7;
    for (const [hora, act, coach] of GRILLA[dd]) {
      if (d === 0 && aMin(hora) <= min) continue;
      res.push({ dia: dd, hora, act, coach, otroDia: d > 0 });
      if (res.length === cuantas) break;
    }
  }
  return res;
}

function pintarPizarra() {
  const { dia, min } = ahoraMendoza();
  $clock.textContent = aHora(min);

  const hoy = GRILLA[dia];
  const enCurso = hoy.find(([hora, act]) => min >= aMin(hora) && min < aMin(hora) + ACTIVIDADES[act].dur);
  let html;

  if (enCurso) {
    const [hora, act, coach] = enCurso;
    const a = ACTIVIDADES[act];
    const fin = aMin(hora) + a.dur;
    html = `<p class="board-state">Ahora, hasta las ${aHora(fin)}</p>
      <p class="board-class">${a.nombre}</p>
      <p class="board-meta">Con ${coach}. Quedan ${fin - min} minutos.</p>`;
  } else {
    const [prox] = proximasDesde(dia, min, 1);
    const a = ACTIVIDADES[prox.act];
    const tomados = ocupados(prox.dia, prox.hora, prox.act);
    const libres = a.cupo - tomados;
    const manana = prox.dia === (dia + 1) % 7;
    const cuando = !prox.otroDia ? `Hoy a las ${prox.hora}` : manana ? `Mañana a las ${prox.hora}` : `El ${DIAS[prox.dia].toLowerCase()} a las ${prox.hora}`;
    const estado = dia === 0 ? 'Hoy está cerrado. La próxima clase es:' : hoy.length && min > aMin(hoy.at(-1)[0]) ? 'Por hoy terminamos. La próxima es:' : 'La próxima clase es:';
    const puntos = Array.from({ length: a.cupo }, (_, i) => `<i class="${i < tomados ? 'taken' : ''}"></i>`).join('');
    html = `<p class="board-state">${estado}</p>
      <p class="board-class">${a.nombre}</p>
      <p class="board-meta">${cuando}, con ${prox.coach}.</p>
      <div class="spots" aria-hidden="true">${puntos}</div>
      <p class="spots-label">${libres > 0 ? `${libres} ${libres === 1 ? 'lugar libre' : 'lugares libres'} de ${a.cupo}` : 'Clase completa'}</p>`;
  }

  const despues = proximasDesde(dia, min, enCurso ? 3 : 4).slice(enCurso ? 0 : 1);
  const lista = despues.map((c) => `<li><time>${c.hora}</time><span>${ACTIVIDADES[c.act].nombre}</span><span>${c.otroDia ? (c.dia === (dia + 1) % 7 ? 'Mañana' : DIAS[c.dia]) : c.coach}</span></li>`).join('');

  if (html !== ultimaPizarra) {
    $now.innerHTML = html;
    $now.querySelector('.board-class').classList.add('chalk-in');
    $next.innerHTML = lista;
    ultimaPizarra = html;
  }
}
pintarPizarra();
setInterval(pintarPizarra, 20000);

/* ---------- horarios ---------- */
const $days = document.getElementById('days');
const $slots = document.getElementById('slots');
const $filters = document.getElementById('filters');
let diaSel = ahoraMendoza().dia || 1;
let filtro = 'todas';

[1, 2, 3, 4, 5, 6].forEach((d) => {
  const b = document.createElement('button');
  b.className = 'day';
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.id = `tab-${d}`;
  b.dataset.dia = d;
  b.innerHTML = `${DIAS[d].slice(0, 3)}${d === ahoraMendoza().dia ? '<small>hoy</small>' : ''}`;
  b.setAttribute('aria-label', DIAS[d]);
  b.addEventListener('click', () => { diaSel = d; pintarGrilla(); });
  $days.append(b);
});

$days.addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  diaSel = ((diaSel - 1 + (e.key === 'ArrowRight' ? 1 : 5)) % 6) + 1;
  pintarGrilla();
  document.getElementById(`tab-${diaSel}`).focus();
});

[['todas', 'Todas'], ...Object.entries(ACTIVIDADES).map(([k, v]) => [k, v.nombre])].forEach(([k, label]) => {
  const b = document.createElement('button');
  b.className = 'chip';
  b.type = 'button';
  b.textContent = label;
  b.dataset.f = k;
  b.addEventListener('click', () => { filtro = k; pintarGrilla(); });
  $filters.append(b);
});

function pintarGrilla() {
  $days.querySelectorAll('.day').forEach((b) => {
    const sel = Number(b.dataset.dia) === diaSel;
    b.setAttribute('aria-selected', sel);
    b.tabIndex = sel ? 0 : -1;
  });
  $filters.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === filtro));
  $slots.setAttribute('aria-labelledby', `tab-${diaSel}`);

  const clases = GRILLA[diaSel].filter(([, act]) => filtro === 'todas' || act === filtro);
  if (!clases.length) {
    $slots.innerHTML = `<p class="slots-empty">No hay ${ACTIVIDADES[filtro].nombre.toLowerCase()} el ${DIAS[diaSel].toLowerCase()}. Probá con otro día o elegí todas las actividades.</p>`;
    return;
  }
  $slots.innerHTML = clases.map(([hora, act, coach]) => {
    const a = ACTIVIDADES[act];
    const libres = a.cupo - ocupados(diaSel, hora, act);
    return `<div class="slot" style="--c:${a.color}">
      <time>${hora}</time>
      <span class="slot-name">${a.nombre}</span>
      <span class="slot-coach">${coach}, ${a.dur} min</span>
      <span class="slot-left ${libres ? '' : 'full'}">${libres ? `${libres} ${libres === 1 ? 'lugar' : 'lugares'}` : 'Completa'}</span>
    </div>`;
  }).join('');
}
pintarGrilla();

/* ---------- planes ---------- */
const $freq = document.getElementById('freq');
const $out = document.getElementById('freq-out');
const $hint = document.getElementById('picker-hint');
const planes = [...document.querySelectorAll('.plan')];

function pintarPlan() {
  const n = Number($freq.value);
  $out.textContent = n === 1 ? '1 vez' : `${n} veces`;
  let elegido;
  planes.forEach((p) => {
    const ok = n >= Number(p.dataset.min) && n <= Number(p.dataset.max);
    p.classList.toggle('match', ok);
    if (ok) elegido = p;
  });
  const nombre = elegido.querySelector('h3').textContent;
  $hint.textContent = n === 1
    ? `Te conviene ${nombre}: te sobra una clase por semana para cuando puedas sumar.`
    : `Te conviene el plan ${nombre}.`;
}
$freq.addEventListener('input', pintarPlan);
pintarPlan();

/* ---------- clase de prueba ---------- */
const $form = document.getElementById('trial-form');
const $act = document.getElementById('actividad');
const $dia = document.getElementById('dia');
const $hora = document.getElementById('hora');
const $err = document.getElementById('form-error');

Object.entries(ACTIVIDADES).forEach(([k, v]) => $act.add(new Option(v.nombre, k)));

function opcionesDia() {
  const act = $act.value;
  const previo = $dia.value;
  $dia.innerHTML = '';
  [1, 2, 3, 4, 5, 6].filter((d) => GRILLA[d].some(([, a]) => a === act)).forEach((d) => $dia.add(new Option(DIAS[d], d)));
  if ([...$dia.options].some((o) => o.value === previo)) $dia.value = previo;
  opcionesHora();
}
function opcionesHora() {
  const act = $act.value;
  $hora.innerHTML = '';
  GRILLA[$dia.value].filter(([, a]) => a === act).forEach(([h, , coach]) => $hora.add(new Option(`${h} con ${coach}`, h)));
}
$act.addEventListener('change', opcionesDia);
$dia.addEventListener('change', opcionesHora);
opcionesDia();

$form.addEventListener('submit', (e) => {
  e.preventDefault();
  const nombre = document.getElementById('nombre').value.trim();
  if (!nombre) {
    $err.textContent = 'Escribí tu nombre así sabemos a quién esperar.';
    document.getElementById('nombre').focus();
    return;
  }
  $err.textContent = '';
  const msg = `¡Hola! Soy ${nombre}. Quiero probar ${ACTIVIDADES[$act.value].nombre.toLowerCase()} el ${DIAS[$dia.value].toLowerCase()} a las ${$hora.value}. ¿Hay lugar?`;
  document.getElementById('wa-msg').innerHTML = esc(msg);
  const wa = document.getElementById('wa');
  wa.hidden = false;
  // reinicia la animación de respuesta
  const reply = wa.querySelector('.wa-reply');
  reply.style.animation = 'none'; void reply.offsetWidth; reply.style.animation = '';
  wa.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
});
