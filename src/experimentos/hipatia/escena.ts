import { escribirLectura, mostrarFase, prepararPaso, resolverPaso } from '../../lib/fases.ts';
import { CURVAS, EXCENTRICIDAD, MAXIMO, PARABOLA, ajustar, anguloA, curva, giro, type Curva } from './cono.ts';
import { LEJOS, anguloHacia, corteDeFrente, corteEnCono, cuchillo, posicion } from './dibujo.ts';
import {
  INICIO, PISTAS_CIELO, RESULTADO_CORTE, avanzar, fase, leer,
  type Apuesta, type Estado, type Fase, type Salida,
} from './reglas.ts';

const escena = document.querySelector<HTMLElement>('#escena-hipatia')!;
const uno = <T extends Element = HTMLElement>(selector: string) => escena.querySelector<T>(selector)!;
const panel = () => uno(`.panel [data-solo="${fase(estado)}"]`);
const dibujo = uno<SVGSVGElement>('#cono');
const cometa = uno<SVGCircleElement>('.cometa');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const INICIAL = 48;
/** Paradas de los botones: pasan por las dos curvas que solo salen en un ángulo exacto. */
const PARADAS = [0, 25, INICIAL, PARABOLA, 72, MAXIMO];

let estado: Estado = INICIO;
let grados = INICIAL;
let halladas = new Set<Curva>();
let espera = 0;
let cuadro = 0;

const DESCRIPCION: Record<Fase, string> = {
  apuesta: 'Un cono atravesado por un cuchillo inclinado',
  cortar: 'Un cono atravesado por un cuchillo inclinado, y el corte visto de frente',
  explorar: 'Un cono y un cuchillo que se puede inclinar, con el corte visto de frente',
  cielo: 'El Sol y la trayectoria de un cometa',
  salida: 'Un cono cortado por un cuchillo',
  lectura: 'Un cono cortado por un cuchillo',
};

function inclinar(nuevo: number) {
  grados = ajustar(nuevo);
  const frente = corteDeFrente(grados);
  uno('.cuchillo').setAttribute('d', cuchillo(grados));
  uno('.corte').setAttribute('d', corteEnCono(grados));
  uno('.relleno').setAttribute('d', frente.relleno);
  uno('.linea').setAttribute('d', frente.linea);
  uno('.copia').setAttribute('d', frente.linea);
  uno('.nombre').textContent = CURVAS[curva(grados)];
}

function anotar() {
  halladas.add(curva(grados));
  for (const li of escena.querySelectorAll<HTMLElement>('[data-hallazgo]'))
    li.classList.toggle('hecho', halladas.has(li.dataset.hallazgo as Curva));
}

/** Si ya están las cuatro curvas, cierra la búsqueda. */
function comprobar() {
  if (halladas.size === 4 && panel().querySelector<HTMLElement>('.continuar')!.hidden)
    resolverPaso(panel(), 'Un cono, un cuchillo y cuatro curvas. El círculo y la parábola solo salen en un ángulo exacto: el cuchillo plano, o paralelo al lado del cono.');
}

/** Hace pasar el cometa por su curva y avisa al terminar. */
function lanzar(c: Curva, alAcabar: () => void) {
  cancelAnimationFrame(cuadro);
  for (const o of escena.querySelectorAll<SVGElement>('[data-orbita]')) o.classList.toggle('visible', o.dataset.orbita === c);
  const e = EXCENTRICIDAD[c];
  // Las curvas cerradas dan una vuelta entera; las abiertas vienen de lejos y se van.
  const fin = e < 1 ? Math.PI : anguloA(e, LEJOS);
  let angulo = -fin;
  let antes = performance.now();
  const paso = (ahora: number) => {
    let dt = quieto.matches ? Infinity : Math.min((ahora - antes) / 1000, 0.05);
    antes = ahora;
    if (dt === Infinity) angulo = fin;
    // Pasos cortos: cerca del Sol el cometa gira muy deprisa.
    for (; dt > 0 && angulo < fin; dt -= 0.004) angulo += giro(e, angulo) * 0.004;
    const [x, y] = posicion(e, Math.min(angulo, fin));
    cometa.setAttribute('cx', x.toFixed(1));
    cometa.setAttribute('cy', y.toFixed(1));
    if (angulo < fin) cuadro = requestAnimationFrame(paso);
    else alAcabar();
  };
  cuadro = requestAnimationFrame(paso);
}

function responder(respuesta: Curva) {
  const cuenta = panel().querySelector('.cuenta')!;
  const pista = PISTAS_CIELO[respuesta];
  if (pista) {
    cuenta.textContent = pista;
    lanzar(respuesta, () => {});
    return;
  }
  cuenta.textContent = '';
  panel().querySelector<HTMLElement>('.respuestas-paso')!.hidden = true;
  lanzar(respuesta, () => {
    for (const o of escena.querySelectorAll('[data-orbita]')) o.classList.add('visible');
    resolverPaso(panel(), 'Se acerca, gira y se va para siempre, como ʻOumuamua en 2017. Y justo en el límite entre volver y no volver está la parábola.');
  });
}

function actualizar(nuevo: Estado) {
  clearTimeout(espera);
  cancelAnimationFrame(cuadro);
  estado = nuevo;
  const f = fase(estado);
  dibujo.setAttribute('aria-label', DESCRIPCION[f]);
  escena.classList.remove('cortado');

  if (f === 'cortar' || f === 'explorar' || f === 'cielo') prepararPaso(panel());
  if (f === 'apuesta') inclinar(INICIAL);
  if (f === 'explorar') {
    halladas = new Set();
    inclinar(INICIAL);
    anotar(); // la elipse ya ha salido en el paso anterior
  }
  if (f === 'cielo') {
    for (const o of escena.querySelectorAll('[data-orbita]')) o.classList.remove('visible');
    const [x, y] = posicion(EXCENTRICIDAD.hiperbola, -1.6);
    cometa.setAttribute('cx', String(x));
    cometa.setAttribute('cy', String(y));
  }
  if (f === 'lectura') {
    const lectura = leer(estado);
    escribirLectura(escena, lectura, lectura.recorrido);
  }

  mostrarFase(escena, f);
}

const parada = (sentido: 1 | -1) => {
  const opciones = PARADAS.filter((p) => (p - grados) * sentido > 0.01);
  return (sentido === 1 ? opciones[0] : opciones[opciones.length - 1]) ?? grados;
};

function girarCuchillo(sentido: 1 | -1) {
  inclinar(parada(sentido));
  anotar();
  comprobar();
}

const acciones: Record<string, () => void> = {
  cortar: () => {
    escena.classList.add('cortado');
    panel().querySelector<HTMLElement>('.respuestas-paso')!.hidden = true;
    espera = window.setTimeout(() => resolverPaso(panel(), RESULTADO_CORTE[estado.apuesta!]), quieto.matches ? 0 : 2500);
  },
  mas: () => girarCuchillo(1),
  menos: () => girarCuchillo(-1),
  seguir: () => actualizar(avanzar(estado)),
  reiniciar: () => actualizar(INICIO),
};

escena.addEventListener('click', (ev) => {
  const boton = (ev.target as Element).closest<HTMLButtonElement>('button');
  if (!boton) return;
  const { apuesta, respuesta, salida, accion } = boton.dataset;
  if (apuesta) actualizar({ ...estado, apuesta: apuesta as Apuesta });
  else if (respuesta) responder(respuesta as Curva);
  else if (salida) actualizar({ ...estado, salida: salida as Salida });
  else if (accion) acciones[accion]();
});

// El cuchillo sigue al dedo o al ratón mientras está pulsado.
function arrastrar(ev: PointerEvent) {
  const caja = dibujo.getBoundingClientRect();
  const escala = 400 / caja.width;
  inclinar(anguloHacia((ev.clientX - caja.left) * escala, (ev.clientY - caja.top) * escala));
  anotar();
}
dibujo.addEventListener('pointerdown', (ev) => {
  if (fase(estado) !== 'explorar' || ev.button !== 0) return;
  dibujo.setPointerCapture(ev.pointerId);
  arrastrar(ev);
});
dibujo.addEventListener('pointermove', (ev) => {
  if (fase(estado) === 'explorar' && dibujo.hasPointerCapture(ev.pointerId)) arrastrar(ev);
});
// El resultado espera a que se levante el dedo: si no, la página se movería bajo él.
dibujo.addEventListener('lostpointercapture', () => {
  if (fase(estado) === 'explorar') comprobar();
});

actualizar(INICIO);
