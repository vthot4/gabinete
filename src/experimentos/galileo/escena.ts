import { mostrarFase, prepararPaso, rellenarLista, resolverPaso } from '../../lib/fases.ts';
import { ALTURA, duracion, recorrido } from './caida.ts';
import { INICIO, PISTAS, PRESENTACION, avanzar, fase, leer, type Apuesta, type Estado, type Fase, type Salida } from './reglas.ts';

type Grupo = 'grande' | 'pequena' | 'atadas' | 'atadas2';
interface Sitio { x: number; nombre: string }
interface Caida {
  /** Segundos que tarda en llegar al suelo. */
  dura: number;
  /** Parte recorrida, de 0 a 1, a los `s` segundos. */
  caido: (s: number) => number;
}
type Caidas = Partial<Record<Grupo, Caida>>;

const escena = document.querySelector<HTMLElement>('#escena-galileo')!;
const uno = <T extends Element = HTMLElement>(selector: string) => escena.querySelector<T>(selector)!;
/** El panel de la fase actual. */
const panel = () => uno(`.panel [data-solo="${fase(estado)}"]`);
const delPanel = (selector: string) => panel().querySelector<HTMLElement>(selector)!;
const dibujo = uno<SVGSVGElement>('#torre');
const GRUPOS = ['grande', 'pequena', 'atadas', 'atadas2'] as const;

const ARRIBA = 118;
const SUELO = 318;
/** Qué se ve en cada fase, dónde y con qué nombre. */
const REPARTO: Record<Fase, Partial<Record<Grupo, Sitio>>> = {
  apuesta: { grande: { x: 160, nombre: 'Grande' }, pequena: { x: 290, nombre: 'Pequeña' } },
  regla: { grande: { x: 160, nombre: 'Grande' }, pequena: { x: 290, nombre: 'Pequeña' } },
  cuerda: { grande: { x: 130, nombre: 'Sola' }, atadas: { x: 240, nombre: 'Atadas' } },
  peso: { grande: { x: 130, nombre: 'Sola: 8 kg' }, atadas: { x: 240, nombre: 'Atadas: 12 kg' } },
  choque: { atadas: { x: 96, nombre: 'Por la cuerda' }, grande: { x: 226, nombre: 'Sola' }, atadas2: { x: 296, nombre: 'Por el peso' } },
  caida: { grande: { x: 100, nombre: 'Grande' }, pequena: { x: 168, nombre: 'Pequeña' }, atadas: { x: 250, nombre: 'Atadas' } },
  lectura: { grande: { x: 100, nombre: 'Grande' }, pequena: { x: 168, nombre: 'Pequeña' }, atadas: { x: 250, nombre: 'Atadas' } },
};

const DESCRIPCION: Record<Fase, string> = {
  apuesta: 'Dos piedras colgadas de lo alto de una torre: una pesa 8 kg y la otra, 4',
  regla: 'Dos piedras colgadas de lo alto de una torre: una pesa 8 kg y la otra, 4',
  cuerda: 'La piedra grande sola, junto a otra igual atada a la pequeña',
  peso: 'La piedra grande sola, de 8 kg, junto a las dos atadas, que suman 12',
  choque: 'La piedra grande sola entre dos parejas iguales de piedras atadas: una cae según la cuerda y la otra, según el peso',
  caida: 'La piedra grande, la pequeña y las dos atadas, en la torre',
  lectura: 'La piedra grande, la pequeña y las dos atadas, en el suelo',
};

// En el mundo de la regla se cae a velocidad constante, y el doble de peso es el doble de rápido.
const segunRegla = (velocidad: number): Caida => ({ dura: 14 / velocidad, caido: (s) => (s * velocidad) / 14 });
const deVerdad = (masas: number[], conAire: boolean): Caida => ({
  dura: duracion(masas, conAire),
  caido: (s) => recorrido(s, masas, conAire) / ALTURA,
});
// Atadas, por la cuerda, van a una velocidad entre la de la pequeña (4) y la de la grande (8).
const SEGUN_REGLA: Partial<Record<Fase, Caidas>> = {
  regla: { grande: segunRegla(8), pequena: segunRegla(4) },
  cuerda: { grande: segunRegla(8), atadas: segunRegla(6) },
  peso: { grande: segunRegla(8), atadas: segunRegla(12) },
  choque: { atadas: segunRegla(6), grande: segunRegla(8), atadas2: segunRegla(12) },
};
const RESULTADO: Partial<Record<Fase, string>> = {
  regla: 'La grande llega cuando la pequeña va por la mitad. Hasta aquí, la regla no da problemas.',
  cuerda: 'La pequeña se queda atrás y frena a la grande. Las atadas llegan después que la grande sola.',
  peso: 'Las atadas pesan más, así que ahora llegan antes que la grande sola.',
};

let estado: Estado = INICIO;
let cuadro = 0;
let espera = 0;

function parar() {
  cancelAnimationFrame(cuadro);
  clearTimeout(espera);
}

function rotulo(g: Grupo, y: number, texto: string, clase: string) {
  const centro = REPARTO[fase(estado)][g]!.x + (g.startsWith('atadas') ? 32 : 0);
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  el.setAttribute('class', `rotulo ${clase}`);
  el.setAttribute('x', String(centro));
  el.setAttribute('y', String(y));
  el.textContent = texto;
  dibujo.append(el);
}

/** Altura del grupo: 0 es colgado y 1, en el suelo. */
function colocar(g: Grupo, caido: number) {
  const el = uno<SVGGElement>(`[data-grupo="${g}"]`);
  el.setAttribute('transform', `translate(${REPARTO[fase(estado)][g]!.x} ${ARRIBA + (SUELO - ARRIBA) * caido})`);
  el.classList.toggle('cae', caido > 0);
}

/** Suelta los grupos a la vez y, al tocar el suelo, escribe debajo el puesto de cada uno. */
function soltar(caidas: Caidas, alAcabar?: () => void) {
  parar();
  for (const p of dibujo.querySelectorAll('.puesto')) p.remove();
  const enElAire = new Map(Object.entries(caidas) as [Grupo, Caida][]);
  const tiempos = [...enElAire.values()].map((c) => c.dura);
  const directo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inicio = performance.now();
  const paso = (ahora: number) => {
    const s = directo ? Infinity : Math.max(0, ahora - inicio) / 1000;
    for (const [g, { dura, caido }] of enElAire) {
      if (s < dura) {
        colocar(g, caido(s));
        continue;
      }
      colocar(g, 1);
      rotulo(g, 340, `${1 + tiempos.filter((t) => t < dura).length}.º`, 'puesto');
      enElAire.delete(g);
    }
    if (enElAire.size) cuadro = requestAnimationFrame(paso);
    else alAcabar?.();
  };
  cuadro = requestAnimationFrame(paso);
}

/** Suelta las piedras del paso actual y, cuando llegan, explica el resultado y deja continuar. */
function soltarPaso() {
  const f = fase(estado);
  if (f === 'choque') return soltar(SEGUN_REGLA.choque!);
  delPanel('.respuestas-paso').hidden = true;
  delPanel('.cuenta').textContent = '';
  soltar(SEGUN_REGLA[f]!, () => resolverPaso(panel(), RESULTADO[f]!));
}

function responder(respuesta: string) {
  const pista = PISTAS[`${fase(estado)}:${respuesta}`];
  if (pista) delPanel('.cuenta').textContent = pista;
  else soltarPaso();
}

const cm = (metros: number) => `${Math.round(metros * 100)} cm`;

function soltarDeVerdad(conAire: boolean) {
  const cuenta = delPanel('.cuenta');
  cuenta.textContent = '';
  const caidas = { grande: deVerdad([8], conAire), pequena: deVerdad([4], conAire), atadas: deVerdad([8, 4], conAire) };
  soltar(caidas, () => {
    const t = caidas.grande.dura;
    const falta = (c: Caida) => cm(ALTURA * (1 - c.caido(t)));
    cuenta.textContent = conAire
      ? `La grande gana por muy poco. Cuando toca el suelo, a las atadas les faltan unos ${falta(caidas.atadas)} y a la pequeña, unos ${falta(caidas.pequena)}. Según la regla, a la pequeña le faltarían ${ALTURA / 2} metros.`
      : `Llegan todas a la vez, a los ${t.toFixed(1).replace('.', ',')} segundos.`;
    delPanel('[data-accion="leer"]').hidden = false;
  });
}

function actualizar(nuevo: Estado) {
  parar();
  estado = nuevo;
  const f = fase(estado);

  dibujo.setAttribute('aria-label', DESCRIPCION[f]);
  for (const r of dibujo.querySelectorAll('.rotulo')) r.remove();
  for (const g of GRUPOS) {
    const sitio = REPARTO[f][g];
    uno(`[data-grupo="${g}"]`).toggleAttribute('hidden', !sitio);
    if (!sitio) continue;
    colocar(g, f === 'lectura' ? 1 : 0);
    rotulo(g, 24, sitio.nombre, 'nombre');
  }

  if (f in RESULTADO) prepararPaso(panel());
  if (f === 'regla') uno('.presentacion').textContent = PRESENTACION[estado.apuesta!];
  if (f === 'choque') espera = window.setTimeout(soltarPaso, 900);
  if (f === 'caida') {
    delPanel('.cuenta').textContent = '';
    delPanel('[data-accion="leer"]').hidden = true;
  }
  if (f === 'lectura') {
    const lectura = leer(estado);
    uno('.criterio').textContent = lectura.criterio;
    uno('.explicacion').textContent = lectura.explicacion;
    uno('.objecion').textContent = lectura.objecion;
    rellenarLista(uno('.apuntes ul'), lectura.recorrido);
  }

  mostrarFase(escena, f);
}

const acciones: Record<string, () => void> = {
  seguir: () => actualizar(avanzar(estado)),
  repetir: soltarPaso,
  'sin-aire': () => soltarDeVerdad(false),
  'con-aire': () => soltarDeVerdad(true),
  leer: () => actualizar({ ...estado, leida: true }),
  reiniciar: () => actualizar(INICIO),
};

escena.addEventListener('click', (ev) => {
  const boton = (ev.target as Element).closest<HTMLButtonElement>('button');
  if (!boton) return;
  const { apuesta, respuesta, salida, accion } = boton.dataset;
  if (apuesta) actualizar({ ...estado, apuesta: apuesta as Apuesta });
  else if (respuesta) responder(respuesta);
  else if (salida) actualizar({ ...estado, salida: salida as Salida });
  else if (accion) acciones[accion]();
});

actualizar(INICIO);
