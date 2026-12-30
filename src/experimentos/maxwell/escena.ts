import { mostrarFase, prepararPaso, rellenarLista, resolverPaso } from '../../lib/fases.ts';
import { TOTAL, avanzarGas, colocadas, convieneAbrir, crearGas, temperatura } from './gas.ts';
import {
  INICIO, MEZCLADA, ORDENADA, PISTAS, avanzar, fase, leer,
  type Apuesta, type Estado, type Fase, type Salida,
} from './reglas.ts';

const escena = document.querySelector<HTMLElement>('#escena-maxwell')!;
const uno = <T extends Element = HTMLElement>(selector: string) => escena.querySelector<T>(selector)!;
const panel = () => uno(`.panel [data-solo="${fase(estado)}"]`);
const caja = uno<SVGSVGElement>('#caja');
const figuras = [...caja.querySelectorAll<SVGGElement>('.molecula')];
const niveles = (['izquierda', 'derecha'] as const).map((l) => uno<SVGRectElement>(`[data-nivel="${l}"]`));
const abrir = uno<HTMLButtonElement>('[data-abrir]');

const LADOS: Record<Fase, [string, string]> = {
  apuesta: ['Frío', 'Caliente'],
  abierta: ['Izquierda', 'Derecha'],
  juego: ['Aquí, lentas', 'Aquí, rápidas'],
  libreta: ['Frío', 'Caliente'],
  salida: ['Frío', 'Caliente'],
  lectura: ['Frío', 'Caliente'],
};

let estado: Estado = INICIO;
let gas = crearGas();
/** Qué se está haciendo con la puerta. `quieta`: nada, y está cerrada. */
let tarea: 'quieta' | 'mezclar' | 'jugar' = 'quieta';
let desde = 0; // segundos de la tarea actual
let pulsada = false;
let abiertaHasta = 0;
let borrado = 0; // temporizador

function pintar(suave = 1) {
  caja.classList.toggle('abierta', gas.abierta);
  gas.moleculas.forEach((m, i) => {
    figuras[i].setAttribute('transform', `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${((Math.atan2(m.vy, m.vx) * 180) / Math.PI).toFixed(0)})`);
  });
  niveles.forEach((nivel, i) => {
    const ahora = nivel.width.baseVal.value;
    const meta = Math.max(12, 130 * temperatura(gas, i === 1));
    nivel.setAttribute('width', (ahora + (meta - ahora) * suave).toFixed(1));
  });
}

function empezar(nueva: typeof tarea) {
  tarea = nueva;
  desde = 0;
  pulsada = false;
  abiertaHasta = 0;
  gas.abierta = nueva === 'mezclar';
}

/** Decide la puerta y comprueba si la tarea ha terminado. */
function dirigir(dt: number) {
  if (tarea === 'quieta') return;
  desde += dt;
  if (tarea === 'mezclar') {
    if (desde < 3 || colocadas(gas) > MEZCLADA) return;
    empezar('quieta');
    resolverPaso(panel(), 'Se han mezclado y las temperaturas se acercan. Al revés no pasa solo: nadie ha visto un café templado volver a calentarse.');
    return;
  }
  gas.abierta = estado.automatico ? convieneAbrir(gas) : pulsada || desde < abiertaHasta;
  const bien = colocadas(gas);
  uno('.progreso').textContent = `${estado.automatico ? 'El demonio trabaja. En' : 'En'} su sitio: ${bien}. Necesitas ${ORDENADA} de ${TOTAL}.`;
  uno<HTMLProgressElement>('progress').value = bien;
  if (bien < ORDENADA) return;
  empezar('quieta');
  estado = { ...estado, apuntes: gas.llegadas.length };
  resolverPaso(panel(), 'Un lado vuelve a estar caliente y el otro, frío. La puerta no ha empujado a ninguna molécula: solo las ha dejado pasar.');
}

let anterior = 0;
function cuadro(ahora: number) {
  requestAnimationFrame(cuadro);
  const dt = Math.min((ahora - anterior) / 1000, 1 / 30);
  anterior = ahora;
  if (fase(estado) === 'lectura' || dt <= 0) return;
  avanzarGas(gas, dt);
  dirigir(dt);
  pintar(Math.min(1, dt * 5));
}

function pulsar(ev: PointerEvent) {
  if (tarea !== 'jugar' || estado.automatico || ev.button !== 0) return;
  (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
  pulsada = true;
  // Un toque corto también da tiempo a que pase una molécula.
  abiertaHasta = desde + 0.6;
}
const soltar = () => { pulsada = false; };
const controles: GlobalEventHandlers[] = [caja, abrir];
for (const el of controles) {
  el.addEventListener('pointerdown', pulsar);
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  el.addEventListener('contextmenu', (ev) => { if (tarea === 'jugar') ev.preventDefault(); });
}
// Con el teclado o un lector de pantalla no hay puntero: cada pulsación abre un momento.
abrir.addEventListener('click', (ev) => { if (ev.detail === 0) abiertaHasta = desde + 0.6; });

function borrarLibreta() {
  const marcas = uno('.apuntes-demonio');
  const calor = uno('.calor div');
  const total = marcas.childElementCount;
  uno('.panel [data-solo="libreta"] .respuestas-paso').hidden = true;
  uno('.panel [data-solo="libreta"] .cuenta').textContent = '';
  borrado = window.setInterval(() => {
    marcas.lastElementChild?.remove();
    const quedan = marcas.childElementCount;
    calor.style.width = `${100 * (1 - quedan / total)}%`;
    uno('.libreta .total').textContent = String(Math.round((estado.apuntes * quedan) / total));
    if (quedan) return;
    clearInterval(borrado);
    resolverPaso(panel(), 'Borrar también cuesta: cada apunte que desaparece suelta un poco de calor. Según Landauer y Bennett, ahí se paga lo que se ganó al ordenar la caja.');
  }, 2200 / total);
}

function actualizar(nuevo: Estado) {
  clearInterval(borrado);
  estado = nuevo;
  const f = fase(estado);

  const [izquierda, derecha] = LADOS[f];
  uno('[data-lado="izquierda"]').textContent = izquierda;
  uno('[data-lado="derecha"]').textContent = derecha;
  empezar('quieta');

  if (f === 'abierta' || f === 'juego' || f === 'libreta') prepararPaso(panel());
  if (f === 'apuesta' || f === 'abierta') gas = crearGas();
  if (f === 'juego') {
    gas.llegadas = [];
    abrir.hidden = uno('[data-accion="automatico"]').hidden = estado.automatico;
    empezar('jugar');
  }
  if (f === 'libreta') {
    uno('.libreta .total').textContent = String(estado.apuntes);
    uno('.calor div').style.width = '0';
    // En la libreta caben dos filas: se ven las últimas llegadas.
    uno('.apuntes-demonio').replaceChildren(
      ...gas.llegadas.slice(-38).map((rapida) => Object.assign(document.createElement('span'), { className: rapida ? 'rapida' : '' })),
    );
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
  mezclar: () => {
    panel().querySelector<HTMLElement>('.respuestas-paso')!.hidden = true;
    empezar('mezclar');
  },
  repetir: () => {
    actualizar(estado);
    acciones.mezclar();
  },
  automatico: () => {
    estado = { ...estado, automatico: true };
    abrir.hidden = uno('[data-accion="automatico"]').hidden = true;
  },
  seguir: () => actualizar(avanzar(estado)),
  reiniciar: () => actualizar(INICIO),
};

escena.addEventListener('click', (ev) => {
  const boton = (ev.target as Element).closest<HTMLButtonElement>('button');
  if (!boton) return;
  const { apuesta, respuesta, salida, accion } = boton.dataset;
  if (apuesta) actualizar({ ...estado, apuesta: apuesta as Apuesta });
  else if (respuesta === 'borrar') borrarLibreta();
  else if (respuesta) panel().querySelector('.cuenta')!.textContent = PISTAS[respuesta]!;
  else if (salida) actualizar({ ...estado, salida: salida as Salida });
  else if (accion) acciones[accion]();
});

actualizar(INICIO);
requestAnimationFrame(cuadro);
