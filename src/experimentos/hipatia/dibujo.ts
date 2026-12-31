// Trazos SVG del cono y de las órbitas. Lo usan tanto el dibujo inicial como la escena.
import { ALTURA, EXCENTRICIDAD, PIVOTE, RADIO, anguloA, cortar, distancia, enElEspacio, type Curva } from './cono';

const GIRO = (20 * Math.PI) / 180;
const PICADO = (18 * Math.PI) / 180;
export const CENTRO = { x: 112, y: 244 };
const FRENTE = { x: 316, y: 158, escala: 0.74 };
export const SOL = { x: 218, y: 150 };

const trazo = (puntos: [number, number][]) => `M${puntos.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

function proyectar([x, y, z]: [number, number, number]): [number, number] {
  const fondo = x * Math.sin(GIRO) + y * Math.cos(GIRO);
  return [CENTRO.x + x * Math.cos(GIRO) - y * Math.sin(GIRO), CENTRO.y - z * Math.cos(PICADO) - fondo * Math.sin(PICADO)];
}

/** Dónde se ve el punto en que el cuchillo cruza el eje. */
export const EJE = proyectar([0, 0, PIVOTE]);
/** Ángulo del cuchillo, en grados, si se tira de él hasta un punto del dibujo. */
export function anguloHacia(x: number, y: number): number {
  let dx = (x - EJE[0]) / Math.cos(GIRO);
  let dz = (EJE[1] - y) / Math.cos(PICADO);
  if (dx < 0) [dx, dz] = [-dx, -dz];
  const grados = (Math.atan2(dz, dx) * 180) / Math.PI;
  // Pasada la vertical, el cuchillo asoma por el otro lado: se queda en el tope.
  return grados < -45 ? 90 : grados;
}

const b = RADIO * Math.sin(PICADO);
const h = ALTURA * Math.cos(PICADO);
const tangente = { x: RADIO * Math.sqrt(1 - (b / h) ** 2), y: (b * b) / h };
export const CONO = {
  base: { cx: CENTRO.x, cy: CENTRO.y, rx: RADIO, ry: b },
  lado: `M${CENTRO.x - tangente.x} ${CENTRO.y - tangente.y}L${CENTRO.x} ${CENTRO.y - h}L${CENTRO.x + tangente.x} ${CENTRO.y - tangente.y}A${RADIO} ${b} 0 1 1 ${CENTRO.x - tangente.x} ${CENTRO.y - tangente.y}Z`,
};

export function cuchillo(grados: number): string {
  const esquinas = ([[-92, -58], [92, -58], [92, 58], [-92, 58]] as const).map(([s, y]) => proyectar(enElEspacio(grados, s, y)));
  return `${trazo(esquinas)}Z`;
}

/** El corte sobre el cono, en perspectiva. */
export function corteEnCono(grados: number): string {
  const { borde } = cortar(grados);
  const lado = (signo: 1 | -1) => borde.map(({ s, y }) => proyectar(enElEspacio(grados, s, signo * y)));
  return `${trazo([...lado(1), ...lado(-1).reverse()])}Z`;
}

/** El mismo corte visto de frente. `linea` es la curva sola, sin el borde de la base. */
export function corteDeFrente(grados: number): { relleno: string; linea: string } {
  const { borde } = cortar(grados);
  const medio = (borde[0].s + borde[borde.length - 1].s) / 2;
  const lado = (signo: 1 | -1) =>
    borde.map(({ s, y }): [number, number] => [FRENTE.x + signo * y * FRENTE.escala, FRENTE.y - (s - medio) * FRENTE.escala]);
  const linea = trazo([...lado(-1), ...lado(1).reverse()]);
  return { relleno: `${linea}Z`, linea };
}
export const CENTRO_FRENTE = FRENTE;

export function posicion(e: number, angulo: number): [number, number] {
  const r = distancia(e, angulo);
  return [SOL.x + r * Math.cos(angulo), SOL.y - r * Math.sin(angulo)];
}
export const LEJOS = 330;
export function orbita(c: Curva): string {
  const e = EXCENTRICIDAD[c];
  const fin = e < 1 ? Math.PI : anguloA(e, LEJOS);
  const puntos = Array.from({ length: 121 }, (_, i) => posicion(e, -fin + (2 * fin * i) / 120));
  return trazo(puntos);
}
