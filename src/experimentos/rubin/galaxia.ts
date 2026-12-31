// Curva de rotación de UGC 2885, una de las 21 galaxias del artículo de Rubin, Ford y Thonnard de 1980.
// Datos: SPARC (Lelli, McGaugh y Schombert, 2016), https://astroweb.case.edu/SPARC/

/** Distancia al centro (kpc), velocidad medida, y contribuciones del gas, el disco y el bulbo (km/s). */
const DATOS = [
  [1.7, 305, 0, 92.31, 265.84], [3.41, 257, 0, 152.76, 236.42], [6.82, 256, 0, 220.93, 175.44],
  [13.67, 271, 0, 244.9, 123.9], [19.49, 282, 0, 240.52, 103.77], [23.36, 287, 28.79, 238.85, 94.78],
  [27.24, 283, 40.2, 232.97, 87.77], [31.22, 280, 45.05, 223.71, 81.99], [35.1, 280, 50.3, 214.74, 77.32],
  [38.97, 281, 59.7, 206.96, 73.38], [42.85, 282, 67.17, 198.69, 69.98], [46.73, 287, 65.05, 189.07, 67.02],
  [50.71, 292, 71.21, 184.25, 64.33], [54.58, 298, 79.19, 180.41, 62.01], [58.46, 298, 83.33, 174.83, 59.92],
  [62.34, 298, 83.33, 168.07, 58.02], [66.21, 298, 82.83, 162.78, 56.3], [70.19, 298, 85.86, 158.17, 54.68],
  [74.07, 298, 86.26, 152.97, 53.23],
] as const;

// Masa por unidad de luz del disco y del bulbo, los valores que usan los autores de SPARC.
const DISCO = 0.5;
const BULBO = 0.7;

export interface Zona { r: number; medida: number; visible: number }
/** `visible` es la velocidad que explica la materia que se ve. */
export const ZONAS: readonly Zona[] = DATOS.map(([r, medida, gas, disco, bulbo]) => ({
  r,
  medida,
  visible: Math.sqrt(gas ** 2 + DISCO * disco ** 2 + BULBO * bulbo ** 2),
}));
export const BORDE = ZONAS[ZONAS.length - 1];

/** Las cinco zonas que mide el jugador. */
export const PUNTOS = [1, 3, 7, 12, 18].map((i) => ZONAS[i]);

/** Toques para completar el halo de materia invisible. */
export const DOSIS = 6;
// Halo casi isotermo: núcleo de 8 kpc y 275 km/s lejos del centro. Ajustado a ojo a estos datos.
const halo2 = (r: number) => 275 ** 2 * (1 - (8 / r) * Math.atan(r / 8));

/** Velocidad con la materia visible y `dosis` partes de la invisible. */
export const velocidad = (z: Zona, dosis: number) => Math.sqrt(z.visible ** 2 + (dosis / DOSIS) * halo2(z.r));

/** Kilos invisibles por cada kilo visible, contando hasta el borde. */
export const proporcion = (dosis: number) => ((dosis / DOSIS) * halo2(BORDE.r)) / BORDE.visible ** 2;

/** Distancia en años luz, redondeada al millar. */
export const aniosLuz = (kpc: number) => Math.round((kpc * 3261.56) / 1000) * 1000;
