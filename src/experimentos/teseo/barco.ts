// Geometría del barco. El casco es una rejilla deformada: u va de popa a proa y v de la borda a la quilla.

export interface Pieza {
  tipo: 'tabla' | 'quilla' | 'mastil' | 'vela';
  nombre: string;
  d: string;
}

const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (x: number) => Math.round(x * 10) / 10;

function punto(u: number, v: number): string {
  const extremo = Math.abs(2 * u - 1);
  const x = mezcla(mezcla(40, 74, v), mezcla(372, 322, v), u);
  const y = mezcla(200 - 26 * extremo ** 3, 292 - 34 * extremo ** 4, v);
  return `${n(x)} ${n(y)}`;
}

const tramo = (desde: number, hasta: number, f: (t: number) => string, pasos = 8) =>
  Array.from({ length: pasos + 1 }, (_, i) => f(mezcla(desde, hasta, i / pasos)));

const HILADAS = 3;
// Las juntas van al tresbolillo, como en un casco de verdad.
const JUNTAS = [
  [0, 0.27, 0.52, 0.76, 1],
  [0, 0.2, 0.44, 0.7, 1],
  [0, 0.3, 0.55, 0.8, 1],
];

const tablas: Pieza[] = JUNTAS.flatMap((juntas, h) =>
  juntas.slice(1).map((fin, i) => {
    const arriba = tramo(juntas[i], fin, (u) => punto(u, h / HILADAS));
    const abajo = tramo(fin, juntas[i], (u) => punto(u, (h + 1) / HILADAS));
    return { tipo: 'tabla' as const, nombre: `tabla ${h * 4 + i + 1}`, d: `M${[...arriba, ...abajo].join('L')}Z` };
  }),
);

const quilla = [
  ...tramo(0, 1, (v) => punto(0, v), 4),
  ...tramo(0, 1, (u) => punto(u, 1), 20).slice(1),
  ...tramo(1, 0, (v) => punto(1, v), 4).slice(1),
].join('L');

/** En orden de dibujo: lo primero queda detrás. */
export const PIEZAS: readonly Pieza[] = [
  { tipo: 'mastil', nombre: 'mástil', d: 'M205 26V200M104 62H306' },
  { tipo: 'vela', nombre: 'vela', d: 'M120 64Q205 72 290 64C303 98 302 138 286 170Q205 156 124 170C108 138 107 98 120 64Z' },
  { tipo: 'quilla', nombre: 'quilla', d: `M58 148C54 122 22 126 26 152L${quilla}L382 146` },
  ...tablas,
];
