// Caída real de bolas de granito, desde el reposo y con resistencia del aire proporcional al cuadrado de la velocidad.

export const ALTURA = 50; // m
const G = 9.81; // m/s²
const GRANITO = 2700; // kg/m³
const AIRE = 1.2; // kg/m³
const ARRASTRE = 0.47; // esfera; a estas velocidades es una aproximación

const seccion = (masa: number) => Math.PI * ((3 * masa) / (4 * Math.PI * GRANITO)) ** (2 / 3);
const suma = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** Cuadrado de la velocidad límite. Unas piedras atadas suman su peso y también su resistencia. */
const limite2 = (masas: readonly number[]) => (2 * suma(masas) * G) / (AIRE * ARRASTRE * suma(masas.map(seccion)));

/** Metros recorridos a los `t` segundos por una o varias piedras atadas (masas en kg). */
export function recorrido(t: number, masas: readonly number[], conAire: boolean): number {
  if (!conAire) return (G * t * t) / 2;
  const v2 = limite2(masas);
  return (v2 / G) * Math.log(Math.cosh((G * t) / Math.sqrt(v2)));
}

/** Segundos que tarda en llegar al suelo. */
export function duracion(masas: readonly number[], conAire: boolean): number {
  if (!conAire) return Math.sqrt((2 * ALTURA) / G);
  const v2 = limite2(masas);
  return (Math.sqrt(v2) / G) * Math.acosh(Math.exp((G * ALTURA) / v2));
}
