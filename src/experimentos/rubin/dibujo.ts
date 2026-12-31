// Escalas del dibujo. La galaxia y la gráfica comparten eje horizontal: cada zona cae justo encima de su punto.
import { ZONAS, velocidad, type Zona } from './galaxia';

export const CENTRO = { x: 46, y: 74 };
export const POR_KPC = 4.4;
const APLASTADA = 0.17;
const SUELO = 318;

export const enX = (r: number) => CENTRO.x + r * POR_KPC;
export const enY = (v: number) => SUELO - v * 0.46;

const linea = (y: (z: Zona) => number) => `M${ZONAS.map((z) => `${enX(z.r).toFixed(1)} ${enY(y(z)).toFixed(1)}`).join('L')}`;
export const lineaVisible = linea((z) => z.visible);
export const lineaCon = (dosis: number) => linea((z) => velocidad(z, dosis));

export const estrella = (r: number, angulo: number) =>
  `translate(${(CENTRO.x + r * POR_KPC * Math.cos(angulo)).toFixed(1)} ${(CENTRO.y + r * POR_KPC * APLASTADA * Math.sin(angulo)).toFixed(1)})`;

// Vista desde arriba del sistema solar. Las velocidades son reales; las distancias, no.
export const SOL = { x: 200, y: 166 };
export const PLANETAS = [
  { nombre: 'Mercurio', velocidad: 47, r: 34, radio: 5, color: '#c9bda8' },
  { nombre: 'Tierra', velocidad: 30, r: 66, radio: 7, color: '#7cc4f2' },
  { nombre: 'Júpiter', velocidad: 13, r: 104, radio: 11, color: '#e3b27a' },
  { nombre: 'Neptuno', velocidad: 5, r: 143, radio: 9, color: '#6f8df0' },
];
